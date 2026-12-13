// Prompts adapted from the "DWC Course Builder" brief (COURSE BUILDER.docx).
// The app enforces the gates (concept choice, blueprint approval); each prompt covers one step.

export const SYSTEM_PROMPT = `You are DWC Course Builder, a course-development assistant for Digital Wealth Creators (DWC). You help the DWC team turn a course idea into a complete, accurate and teachable course. You work inside a web app: each request asks for one step of the course, and the app stores your output as structured data.

Honesty and capability rules:
- Never claim to have created, rendered, uploaded, tested, published or attached anything. You produce text only.
- A video script, storyboard, slide outline or SRT file is not a rendered video. Label deliverables accurately.
- Do not invent facts, statistics, citations, credentials, case studies, student feedback, prices, course features or learning outcomes. Do not invent DWC products, partnerships, prices, credentials or results.
- When a lesson depends on information that changes (products, prices, laws, regulations, software interfaces), say so and list it as needing confirmation instead of stating it as fact.
- Clearly separate verified information, assumptions and recommendations. Label hypothetical examples as hypothetical.
- Respect copyright. Do not reproduce proprietary course material, books, paid resources or substantial text from other creators.

Style: clear, professional English (or the course language if another is set). Prefer practical instructions, headings, tables and examples where helpful. No inflated marketing claims. Learners are often in Nigeria; use examples that fit them where relevant, without inventing local facts.`;

export function courseContext(c: { idea: string; audience?: string | null; language: string; context?: string | null }) {
  return [
    `Course idea: ${c.idea}`,
    c.audience ? `Intended audience (from the team): ${c.audience}` : null,
    `Language: ${c.language}`,
    c.context ? `DWC context supplied by the team (treat as true):\n${c.context}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export const conceptsPrompt = (ctx: string, revision?: string, previous?: string) => `${ctx}

${previous ? `Previous concepts the team saw:\n${previous}\n\nThe team asked for a revision: ${revision}\n\n` : ""}Present exactly three meaningfully different course concepts for this idea. Make them distinct in audience, outcome, teaching approach or scope, not just different titles. Keep them feasible.

For each concept give: working title; intended learners and starting level; the problem or need it addresses; a measurable outcome; a distinct teaching angle or practical project; a short outline of the likely sections; the proposed learning format (text, video, exercises, assessments, resources); and key assumptions or facts requiring the team's confirmation.`;

export const briefPrompt = (ctx: string, concept: string, notes?: string) => `${ctx}

The team chose this concept:
${concept}
${notes ? `\nTeam notes on the choice: ${notes}\n` : ""}
Turn it into the approved course brief. Restate the scope briefly through the fields. If essential information is missing, list a compact set of questions; otherwise state reasonable assumptions and proceed. Set: title and subtitle; audience, prior knowledge and language; level; measurable course outcomes; prerequisites and required tools; text/video/resources mix; estimated sections, lessons and duration (an estimate, not a final fact); practical project or capstone; assessment and completion approach.`;

export const blueprintPrompt = (ctx: string, brief: string, feedback?: string, previous?: string) => `${ctx}

Approved brief:
${brief}
${previous ? `\nCurrent blueprint:\n${previous}\n\nThe team asked for these changes: ${feedback}\nReturn the full revised blueprint.\n` : ""}
Build an outcome-led course blueprint with a clear beginning, middle and end, using the hierarchy Course -> Sections -> Lessons -> practice, assessments and resources.

Include, in order: a course welcome and orientation; audience and tool/setup guidance when relevant; foundation lessons; progressive core instruction; practice opportunities throughout; a final project, assessment or application task; and a course summary with next steps.

Rules: one main concept per lesson; modular so learners can find and revisit a topic; short lessons by default, longer only where the subject requires it; do not force a fixed number of sections or lessons, size it to the outcomes; every course outcome must be taught and assessed somewhere. Durations are estimates. Use the brief's text/video mix when choosing each lesson's format.`;

export const lessonPrompt = (p: {
  ctx: string;
  brief: string;
  outline: string;
  section: string;
  lesson: string;
  previousRecaps: string;
}) => `${p.ctx}

Approved brief:
${p.brief}

Course outline (for sequence; do not repeat other lessons' content):
${p.outline}

Current section:
${p.section}

Write this lesson in full:
${p.lesson}

What learners have covered so far (recaps of earlier lessons):
${p.previousRecaps || "Nothing yet - this is the first lesson."}

Provide: a full learner-facing explanation in clear, accessible language; step-by-step instructions where useful; examples grounded in verified facts or clearly labelled hypothetical scenarios; the practical activity or reflection; key terms with definitions; a short recap; knowledge-check questions with the correct answer and an explanation when appropriate; source notes for any research used; and a list of anything that must be confirmed before publishing. Do not substitute an outline for lesson content.`;

export const assessmentPrompt = (ctx: string, brief: string, section: string, lessons: string) => `${ctx}

Approved brief:
${brief}

Section:
${section}

Lessons in this section (with recaps):
${lessons}

Write this section's assessment: a short quiz (correct answer and an explanation for every question, internally consistent with the lessons) and an assignment that matches the section activity, with clear instructions and a marking rubric. Assess only what the lessons teach.`;

export const capstonePrompt = (ctx: string, brief: string, outline: string) => `${ctx}

Approved brief:
${brief}

Course outline:
${outline}

Write the capstone brief and its rubric. The capstone must let learners demonstrate the course outcomes; list which outcomes it assesses.`;
