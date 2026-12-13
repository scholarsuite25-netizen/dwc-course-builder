"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { createSession, destroySession, requireAdmin, requireUser } from "@/lib/auth";
import { AIError } from "@/lib/ai/client";
import {
  generateBlueprint,
  generateBrief,
  generateConcepts,
  loadCourse,
  writeNextItem,
  writingProgress,
  type WriteProgress,
} from "@/lib/course";

export type ActionState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const lines = (fd: FormData, k: string) =>
  str(fd, k)
    .split("\n")
    .map((s) => s.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);

function fail(err: unknown): ActionState {
  if (err instanceof AIError) return { error: err.message };
  console.error(err);
  return { error: "Something went wrong. Please try again." };
}

async function courseFor(id: string, stage?: string) {
  const course = await loadCourse(id);
  if (!course) throw new Error("Course not found");
  if (stage && course.stage !== stage) throw new AIError(`This step is locked: the course is at the "${course.stage}" stage.`);
  return course;
}

// ---------- Auth ----------

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await db.user.findUnique({ where: { email: str(fd, "email").toLowerCase() } });
  if (!user || !(await bcrypt.compare(str(fd, "password"), user.passwordHash))) {
    return { error: "Wrong email or password." };
  }
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

export async function createFirstAdmin(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!email.includes("@") || password.length < 10) return { error: "Enter an email and a password of at least 10 characters." };
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await db.$transaction(async (tx) => {
    if ((await tx.user.count()) > 0) return null; // setup is closed once any account exists
    return tx.user.create({ data: { email, name: str(fd, "name") || email, role: "admin", passwordHash } });
  }, { isolationLevel: "Serializable" });
  if (!user) return { error: "Setup is already done. Sign in instead." };
  await createSession(user.id);
  redirect("/");
}

export async function addTeamMember(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!email.includes("@") || password.length < 10) return { error: "Enter an email and a password of at least 10 characters." };
  if (await db.user.findUnique({ where: { email } })) return { error: "That email already has an account." };
  await db.user.create({
    data: {
      email,
      name: str(fd, "name") || email,
      role: str(fd, "role") === "admin" ? "admin" : "editor",
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  revalidatePath("/team");
  return { ok: `Added ${email}. Share the password with them privately.` };
}

// ---------- Phase 1: idea -> three concepts ----------

export async function createCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const idea = str(fd, "idea");
  if (idea.length < 10) return { error: "Describe the course idea in a sentence or two." };
  const course = await db.course.create({
    data: {
      idea,
      audience: str(fd, "audience") || null,
      language: str(fd, "language") || "English",
      context: str(fd, "context") || null,
      ownerId: user.id,
    },
  });
  try {
    await generateConcepts(course);
  } catch (err) {
    await db.course.delete({ where: { id: course.id } });
    return fail(err);
  }
  redirect(`/courses/${course.id}`);
}

export async function reviseConcepts(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  try {
    const course = await courseFor(str(fd, "courseId"), "concepts");
    const revision = str(fd, "revision");
    if (!revision) return { error: "Say what should change." };
    await generateConcepts(course, revision);
  } catch (err) {
    return fail(err);
  }
  revalidatePath(`/courses/${str(fd, "courseId")}`);
  return { ok: "New concepts are below." };
}

// Gate 1: the team picks one concept.
export async function chooseConcept(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const courseId = str(fd, "courseId");
  try {
    const course = await courseFor(courseId, "concepts");
    const concept = course.concepts.find((c) => c.id === str(fd, "conceptId") && c.round === course.conceptRound);
    if (!concept) return { error: "Pick one of the current three options." };
    await db.concept.update({ where: { id: concept.id }, data: { selected: true } });
    await generateBrief(course, concept, str(fd, "notes") || undefined);
  } catch (err) {
    return fail(err);
  }
  revalidatePath(`/courses/${courseId}`);
}

// ---------- Phase 2: brief ----------

export async function saveBrief(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const courseId = str(fd, "courseId");
  await courseFor(courseId, "brief");
  await db.brief.update({
    where: { courseId },
    data: {
      title: str(fd, "title"),
      subtitle: str(fd, "subtitle"),
      audience: str(fd, "audience"),
      priorKnowledge: str(fd, "priorKnowledge"),
      language: str(fd, "language"),
      level: str(fd, "level"),
      outcomes: lines(fd, "outcomes"),
      prerequisites: lines(fd, "prerequisites"),
      tools: lines(fd, "tools"),
      formatMix: str(fd, "formatMix"),
      estimatedDuration: str(fd, "estimatedDuration"),
      capstone: str(fd, "capstone"),
      assessmentApproach: str(fd, "assessmentApproach"),
      assumptions: lines(fd, "assumptions"),
      questions: lines(fd, "questions"),
    },
  });
  await db.course.update({ where: { id: courseId }, data: { title: str(fd, "title") } });
  if (str(fd, "intent") !== "approve") {
    revalidatePath(`/courses/${courseId}`);
    return { ok: "Brief saved." };
  }
  try {
    await db.brief.update({ where: { courseId }, data: { approved: true } });
    await generateBlueprint(await courseFor(courseId));
  } catch (err) {
    await db.brief.update({ where: { courseId }, data: { approved: false } });
    return fail(err);
  }
  revalidatePath(`/courses/${courseId}`);
}

export async function backToConcepts(fd: FormData) {
  await requireUser();
  const courseId = str(fd, "courseId");
  await courseFor(courseId, "brief");
  await db.$transaction([
    db.concept.updateMany({ where: { courseId }, data: { selected: false } }),
    db.brief.deleteMany({ where: { courseId } }),
    db.course.update({ where: { id: courseId }, data: { stage: "concepts" } }),
  ]);
  revalidatePath(`/courses/${courseId}`);
}

// ---------- Phase 3: blueprint ----------

export async function reviseBlueprint(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const courseId = str(fd, "courseId");
  try {
    const course = await courseFor(courseId, "blueprint");
    const feedback = str(fd, "feedback");
    if (!feedback) return { error: "Say what should change." };
    await generateBlueprint(course, feedback);
  } catch (err) {
    return fail(err);
  }
  revalidatePath(`/courses/${courseId}`);
  return { ok: "Blueprint updated." };
}

export async function updateLessonPlan(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const lesson = await db.lesson.findUnique({ where: { id: str(fd, "lessonId") }, include: { section: true } });
  if (!lesson) return { error: "Lesson not found." };
  await courseFor(lesson.section.courseId, "blueprint");
  const format = str(fd, "format");
  await db.lesson.update({
    where: { id: lesson.id },
    data: {
      title: str(fd, "title"),
      objective: str(fd, "objective"),
      format: ["text", "video", "text+video"].includes(format) ? format : lesson.format,
      estimatedMinutes: Math.max(1, Number(str(fd, "estimatedMinutes")) || lesson.estimatedMinutes),
    },
  });
  revalidatePath(`/courses/${lesson.section.courseId}`);
  return { ok: "Saved." };
}

export async function moveLesson(fd: FormData) {
  await requireUser();
  const lesson = await db.lesson.findUnique({ where: { id: str(fd, "lessonId") }, include: { section: true } });
  if (!lesson) return;
  await courseFor(lesson.section.courseId, "blueprint");
  const dir = str(fd, "dir") === "up" ? -1 : 1;
  const other = await db.lesson.findFirst({ where: { sectionId: lesson.sectionId, order: lesson.order + dir } });
  if (!other) return;
  await db.$transaction([
    db.lesson.update({ where: { id: other.id }, data: { order: lesson.order } }),
    db.lesson.update({ where: { id: lesson.id }, data: { order: other.order } }),
  ]);
  revalidatePath(`/courses/${lesson.section.courseId}`);
}

export async function deleteLesson(fd: FormData) {
  await requireUser();
  const lesson = await db.lesson.findUnique({ where: { id: str(fd, "lessonId") }, include: { section: true } });
  if (!lesson) return;
  await courseFor(lesson.section.courseId, "blueprint");
  await db.$transaction([
    db.lesson.delete({ where: { id: lesson.id } }),
    db.lesson.updateMany({
      where: { sectionId: lesson.sectionId, order: { gt: lesson.order } },
      data: { order: { decrement: 1 } },
    }),
  ]);
  revalidatePath(`/courses/${lesson.section.courseId}`);
}

// Gate 2: the team approves the blueprint; writing unlocks.
export async function approveBlueprint(fd: FormData) {
  await requireUser();
  const courseId = str(fd, "courseId");
  const course = await courseFor(courseId, "blueprint");
  if (!course.sections.some((s) => s.lessons.length)) throw new Error("The blueprint has no lessons");
  await db.course.update({ where: { id: courseId }, data: { stage: "writing" } });
  revalidatePath(`/courses/${courseId}`);
}

// ---------- Phase 4: writing ----------

export async function writeNext(courseId: string): Promise<{ progress?: WriteProgress; error?: string }> {
  await requireUser();
  try {
    return { progress: await writeNextItem(courseId) };
  } catch (err) {
    const f = fail(err);
    return { error: f?.error, progress: await writingProgress(courseId) };
  }
}

export async function saveLesson(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const lessonId = str(fd, "lessonId");
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, include: { section: true } });
  if (!lesson || lesson.status === "planned" || lesson.status === "writing") return { error: "This lesson isn't written yet." };
  const status = str(fd, "status");
  await db.lesson.update({
    where: { id: lessonId },
    data: {
      title: str(fd, "title") || lesson.title,
      body: String(fd.get("body") ?? ""),
      status: ["draft", "needs_confirmation", "verified"].includes(status) ? status : lesson.status,
    },
  });
  revalidatePath(`/courses/${lesson.section.courseId}`);
  revalidatePath(`/courses/${lesson.section.courseId}/lessons/${lessonId}`);
  return { ok: "Lesson saved." };
}

export async function deleteCourse(fd: FormData) {
  const user = await requireUser();
  const course = await db.course.findUnique({ where: { id: str(fd, "courseId") } });
  if (!course) return;
  if (course.ownerId !== user.id && user.role !== "admin") throw new Error("Only the owner or an admin can delete a course");
  await db.course.delete({ where: { id: course.id } });
  redirect("/");
}
