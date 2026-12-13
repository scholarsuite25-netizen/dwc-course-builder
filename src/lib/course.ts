import "server-only";
import type { Brief, Concept, Course, Lesson, Section } from "@prisma/client";
import { db } from "./db";
import { generate, AIError } from "./ai/client";
import {
  ConceptsSchema,
  BriefSchema,
  BlueprintSchema,
  LessonSchema,
  AssessmentSchema,
  CapstoneSchema,
  type BlueprintOut,
} from "./ai/schemas";
import {
  courseContext,
  conceptsPrompt,
  briefPrompt,
  blueprintPrompt,
  lessonPrompt,
  assessmentPrompt,
  capstonePrompt,
} from "./ai/prompts";

export const STAGES = ["concepts", "brief", "blueprint", "writing", "done"] as const;
export type Stage = (typeof STAGES)[number];

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
const bullets = (v: unknown) => list(v).map((s) => `- ${s}`).join("\n");

export function conceptText(c: Concept) {
  return `Option ${c.option}: ${c.title}
Learners: ${c.learners}
Problem: ${c.problem}
Outcome: ${c.outcome}
Angle: ${c.angle}
Outline:\n${bullets(c.outline)}
Format: ${c.format}
Assumptions:\n${bullets(c.assumptions)}`;
}

export function briefText(b: Brief) {
  return `Title: ${b.title} - ${b.subtitle}
Audience: ${b.audience} (prior knowledge: ${b.priorKnowledge})
Language: ${b.language}; level: ${b.level}
Outcomes:\n${bullets(b.outcomes)}
Prerequisites:\n${bullets(b.prerequisites)}
Tools:\n${bullets(b.tools)}
Format mix: ${b.formatMix}
Estimated size: ${b.estimatedDuration}
Capstone: ${b.capstone || "none"}
Assessment: ${b.assessmentApproach}
Assumptions:\n${bullets(b.assumptions)}`;
}

type SectionWithLessons = Section & { lessons: Lesson[] };

export function outlineText(sections: SectionWithLessons[]) {
  return sections
    .map(
      (s) =>
        `${s.order}. ${s.title} (outcome: ${s.outcome})\n` +
        s.lessons.map((l) => `   ${s.order}.${l.order} ${l.title} - ${l.objective} [${l.format}]`).join("\n"),
    )
    .join("\n");
}

function sectionText(s: Section) {
  return `${s.order}. ${s.title}\nOutcome: ${s.outcome}\nActivity: ${s.activity}\nMaterials:\n${bullets(s.materials)}`;
}

function lessonPlanText(l: Lesson) {
  return `Title: ${l.title}
Main concept: ${l.concept}
Objective: ${l.objective}
Prerequisite: ${l.prerequisite || "none"}
Format: ${l.format}
Target length: about ${l.estimatedMinutes} minutes
Practice prompt: ${l.practicePrompt}
Resources: ${list(l.resources).join(", ") || "none"}`;
}

export async function loadCourse(id: string) {
  return db.course.findUnique({
    where: { id },
    include: {
      concepts: { orderBy: [{ round: "desc" }, { option: "asc" }] },
      brief: true,
      sections: { orderBy: { order: "asc" }, include: { lessons: { orderBy: { order: "asc" } } } },
      owner: { select: { name: true } },
    },
  });
}
export type FullCourse = NonNullable<Awaited<ReturnType<typeof loadCourse>>>;

// ---------- Phase 1: concepts ----------

export async function generateConcepts(course: Course, revision?: string) {
  let previous: string | undefined;
  if (revision) {
    const prev = await db.concept.findMany({ where: { courseId: course.id, round: course.conceptRound } });
    previous = prev.map(conceptText).join("\n\n");
  }
  const out = await generate({
    kind: "concepts",
    schema: ConceptsSchema,
    prompt: conceptsPrompt(courseContext(course), revision, previous),
    courseId: course.id,
    effort: "high",
  });
  if (out.concepts.length !== 3) throw new AIError("Expected exactly three concepts. Please try again.");
  const round = revision ? course.conceptRound + 1 : course.conceptRound;
  await db.$transaction([
    db.course.update({ where: { id: course.id }, data: { conceptRound: round } }),
    db.concept.createMany({
      data: out.concepts.map((c, i) => ({ ...c, courseId: course.id, round, option: i + 1 })),
    }),
  ]);
}

// ---------- Phase 2: brief ----------

export async function generateBrief(course: Course, concept: Concept, notes?: string) {
  const out = await generate({
    kind: "brief",
    schema: BriefSchema,
    prompt: briefPrompt(courseContext(course), conceptText(concept), notes),
    courseId: course.id,
    effort: "high",
  });
  await db.brief.upsert({
    where: { courseId: course.id },
    create: { ...out, courseId: course.id },
    update: { ...out, approved: false },
  });
  await db.course.update({ where: { id: course.id }, data: { title: out.title, stage: "brief" } });
}

// ---------- Phase 3: blueprint ----------

async function saveBlueprint(courseId: string, bp: BlueprintOut) {
  await db.$transaction(async (tx) => {
    await tx.section.deleteMany({ where: { courseId } });
    for (const [si, s] of bp.sections.entries()) {
      await tx.section.create({
        data: {
          courseId,
          order: si + 1,
          title: s.title,
          outcome: s.outcome,
          activity: s.activity,
          materials: s.materials,
          estimatedMinutes: s.estimatedMinutes,
          handoff: s.handoff,
          lessons: {
            create: s.lessons.map((l, li) => ({
              order: li + 1,
              title: l.title,
              concept: l.concept,
              objective: l.objective,
              prerequisite: l.prerequisite || null,
              format: l.format,
              estimatedMinutes: l.estimatedMinutes,
              practicePrompt: l.practicePrompt,
              resources: l.resources,
            })),
          },
        },
      });
    }
    await tx.course.update({ where: { id: courseId }, data: { stage: "blueprint" } });
  });
}

export async function generateBlueprint(course: FullCourse, feedback?: string) {
  if (!course.brief) throw new Error("No brief");
  const previous = feedback ? outlineText(course.sections) : undefined;
  const out = await generate({
    kind: "blueprint",
    schema: BlueprintSchema,
    prompt: blueprintPrompt(courseContext(course), briefText(course.brief), feedback, previous),
    courseId: course.id,
    effort: "high",
  });
  if (out.sections.length === 0) throw new AIError("The blueprint came back empty. Please try again.");
  await saveBlueprint(course.id, out);
}

// ---------- Phase 4: writing, one item at a time ----------

export type WriteProgress = { done: boolean; written: number; total: number; next: string | null };

export async function writingProgress(courseId: string): Promise<WriteProgress> {
  const course = await loadCourse(courseId);
  if (!course) throw new Error("Course not found");
  const lessons = course.sections.flatMap((s) => s.lessons);
  const hasCapstone = Boolean(course.brief?.capstone?.trim());
  const total = lessons.length + course.sections.length + (hasCapstone ? 1 : 0);
  const written =
    lessons.filter((l) => l.status !== "planned" && l.status !== "writing").length +
    course.sections.filter((s) => s.assessmentStatus !== "pending").length +
    (hasCapstone && course.capstone ? 1 : 0);
  const nextLesson = lessons.find((l) => l.status === "planned" || l.status === "writing");
  const nextSection = course.sections.find((s) => s.assessmentStatus === "pending");
  const next = nextLesson
    ? `Lesson: ${nextLesson.title}`
    : nextSection
      ? `Assessment for section ${nextSection.order}: ${nextSection.title}`
      : hasCapstone && !course.capstone
        ? "Capstone brief and rubric"
        : null;
  return { done: next === null, written, total, next };
}

const STALE_MS = 10 * 60 * 1000;

async function finish(courseId: string) {
  const p = await writingProgress(courseId);
  if (p.done) await db.course.update({ where: { id: courseId }, data: { stage: "done" } });
  return p;
}

/** Writes the next unfinished item (lesson, then section assessments, then capstone). Safe to call repeatedly. */
export async function writeNextItem(courseId: string): Promise<WriteProgress> {
  const course = await loadCourse(courseId);
  if (!course || !course.brief) throw new Error("Course not found");
  if (course.stage !== "writing") return writingProgress(courseId);
  const ctx = courseContext(course);
  const brief = briefText(course.brief);
  const outline = outlineText(course.sections);

  const lessons = course.sections.flatMap((s) => s.lessons.map((l) => ({ l, s })));
  const target = lessons.find(
    ({ l }) => l.status === "planned" || (l.status === "writing" && Date.now() - l.updatedAt.getTime() > STALE_MS),
  );

  if (target) {
    // Claim the lesson so a second tab doesn't write it too.
    const claimed = await db.lesson.updateMany({
      where: { id: target.l.id, status: target.l.status, updatedAt: target.l.updatedAt },
      data: { status: "writing" },
    });
    if (claimed.count === 0) return writingProgress(courseId);
    try {
      const idx = lessons.indexOf(target);
      const previousRecaps = lessons
        .slice(0, idx)
        .filter(({ l }) => l.recap)
        .map(({ l }) => `${l.title}: ${list(l.recap).join("; ")}`)
        .join("\n");
      const out = await generate({
        kind: "lesson",
        schema: LessonSchema,
        prompt: lessonPrompt({ ctx, brief, outline, section: sectionText(target.s), lesson: lessonPlanText(target.l), previousRecaps }),
        courseId,
      });
      await db.lesson.update({
        where: { id: target.l.id },
        data: { ...out, status: out.needsConfirmation.length ? "needs_confirmation" : "draft" },
      });
    } catch (err) {
      await db.lesson.update({ where: { id: target.l.id }, data: { status: "planned" } });
      throw err;
    }
    return finish(courseId);
  }
  if (lessons.some(({ l }) => l.status === "writing")) return writingProgress(courseId); // another tab is busy

  const section = course.sections.find((s) => s.assessmentStatus === "pending");
  if (section) {
    const lessonsText = section.lessons
      .map((l) => `${l.title}: ${l.objective}\nRecap: ${list(l.recap).join("; ")}`)
      .join("\n\n");
    const out = await generate({
      kind: "assessment",
      schema: AssessmentSchema,
      prompt: assessmentPrompt(ctx, brief, sectionText(section), lessonsText),
      courseId,
    });
    await db.section.update({ where: { id: section.id }, data: { assessment: out, assessmentStatus: "draft" } });
    return finish(courseId);
  }

  if (course.brief.capstone.trim() && !course.capstone) {
    const out = await generate({
      kind: "capstone",
      schema: CapstoneSchema,
      prompt: capstonePrompt(ctx, brief, outline),
      courseId,
    });
    await db.course.update({ where: { id: courseId }, data: { capstone: out } });
  }
  return finish(courseId);
}
