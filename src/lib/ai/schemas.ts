import { z } from "zod";

// Phase 1: exactly three distinct concepts, 8 fields each (source brief, Phase 1).
export const ConceptSchema = z.object({
  title: z.string().describe("Working title"),
  learners: z.string().describe("Intended learners and starting level"),
  problem: z.string().describe("The problem or need it addresses"),
  outcome: z.string().describe("A measurable outcome learners should achieve"),
  angle: z.string().describe("Distinct teaching angle or practical project"),
  outline: z.array(z.string()).describe("Short outline: the likely sections, in order"),
  format: z.string().describe("Proposed learning format: text, video, exercises, assessments, resources"),
  assumptions: z.array(z.string()).describe("Key assumptions or facts requiring the team's confirmation"),
});
export const ConceptsSchema = z.object({ concepts: z.array(ConceptSchema) });
export type ConceptOut = z.infer<typeof ConceptSchema>;

// Phase 2: the approved brief.
export const BriefSchema = z.object({
  title: z.string(),
  subtitle: z.string(),
  audience: z.string(),
  priorKnowledge: z.string(),
  language: z.string(),
  level: z.string().describe("Beginner, Intermediate or Advanced"),
  outcomes: z.array(z.string()).describe("Measurable course outcomes, each starting with an action verb"),
  prerequisites: z.array(z.string()),
  tools: z.array(z.string()).describe("Required tools or software"),
  formatMix: z.string().describe("Text, video and resources mix"),
  estimatedDuration: z.string().describe("Estimated sections, lessons and duration, labelled as an estimate"),
  capstone: z.string().describe("Practical project or capstone; empty string if none"),
  assessmentApproach: z.string().describe("Assessment and completion approach"),
  assumptions: z.array(z.string()).describe("Reasonable assumptions you made"),
  questions: z.array(z.string()).describe("Only questions whose answers materially change the course; empty if none"),
});
export type BriefOut = z.infer<typeof BriefSchema>;

// Phase 3: blueprint.
export const BlueprintLessonSchema = z.object({
  title: z.string(),
  concept: z.string().describe("The one main concept or skill"),
  objective: z.string().describe("Measurable lesson objective"),
  prerequisite: z.string().describe("Title of a prerequisite lesson, or empty string"),
  format: z.enum(["text", "video", "text+video"]),
  estimatedMinutes: z.number().int(),
  practicePrompt: z.string().describe("Practice or reflection prompt"),
  resources: z.array(z.string()).describe("Resources or downloadable files needed"),
});
export const BlueprintSectionSchema = z.object({
  title: z.string(),
  outcome: z.string().describe("Section learning outcome"),
  lessons: z.array(BlueprintLessonSchema),
  activity: z.string().describe("Practice activity or assessment for the section"),
  materials: z.array(z.string()).describe("Required materials/resources"),
  estimatedMinutes: z.number().int().describe("Estimated learner time for the section"),
  handoff: z.string().describe("How this section prepares learners for the next one"),
});
export const BlueprintSchema = z.object({ sections: z.array(BlueprintSectionSchema) });
export type BlueprintOut = z.infer<typeof BlueprintSchema>;

// Phase 4: full lesson.
export const LessonSchema = z.object({
  body: z
    .string()
    .describe(
      "The full learner-facing lesson in Markdown: explanation, step-by-step instructions where useful, examples (verified or clearly labelled hypothetical), and the practical activity. Do not include the title, key terms, recap or quiz here.",
    ),
  keyTerms: z.array(z.object({ term: z.string(), definition: z.string() })),
  recap: z.array(z.string()).describe("Key takeaways"),
  knowledgeCheck: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      answer: z.string().describe("The correct option, copied exactly"),
      explanation: z.string(),
    }),
  ),
  sourceNotes: z.array(z.string()).describe("References or source notes; empty if none were used"),
  needsConfirmation: z
    .array(z.string())
    .describe("Facts, figures, prices, laws or interface steps that may be out of date or that you could not verify"),
});
export type LessonOut = z.infer<typeof LessonSchema>;

// Section assessment: a quiz, an assignment, or both.
export const AssessmentSchema = z.object({
  quiz: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      answer: z.string(),
      explanation: z.string(),
    }),
  ),
  assignment: z.object({
    title: z.string(),
    instructions: z.string().describe("Markdown"),
    rubric: z.array(z.object({ criterion: z.string(), excellent: z.string(), adequate: z.string(), needsWork: z.string() })),
  }),
});
export type AssessmentOut = z.infer<typeof AssessmentSchema>;

export const CapstoneSchema = z.object({
  title: z.string(),
  brief: z.string().describe("Markdown capstone brief: scenario, deliverables, steps, submission"),
  rubric: z.array(z.object({ criterion: z.string(), excellent: z.string(), adequate: z.string(), needsWork: z.string() })),
  outcomesAssessed: z.array(z.string()),
});
export type CapstoneOut = z.infer<typeof CapstoneSchema>;
