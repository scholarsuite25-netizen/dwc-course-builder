// Canned AI output for AI_MOCK=1: lets the team demo and test the full flow without API calls.
// Everything here is clearly labelled as sample text.
import type { Kind } from "./client";

const rubric = [
  { criterion: "Completeness", excellent: "All parts done", adequate: "Most parts done", needsWork: "Key parts missing" },
  { criterion: "Accuracy", excellent: "No errors", adequate: "Minor errors", needsWork: "Major errors" },
];

let counter = 0;

export function mockOutput(kind: Kind, prompt: string): unknown {
  counter += 1;
  switch (kind) {
    case "concepts":
      return {
        concepts: [1, 2, 3].map((n) => ({
          title: `[Sample] Concept ${n}${prompt.includes("revision") ? " (revised)" : ""}`,
          learners: ["Complete beginners", "Small business owners", "Working professionals"][n - 1],
          problem: "Sample problem statement.",
          outcome: "Learners will be able to complete a sample task.",
          angle: ["Project-based", "Case-study led", "Fast-track checklist"][n - 1],
          outline: ["Welcome and setup", "Foundations", "Core skills", "Final project"],
          format: "Text lessons, short videos, exercises and a quiz per section",
          assumptions: ["Learners have a smartphone or laptop"],
        })),
      };
    case "brief":
      return {
        title: "[Sample] Course title",
        subtitle: "A sample subtitle",
        audience: "Beginners",
        priorKnowledge: "None",
        language: "English",
        level: "Beginner",
        outcomes: ["Explain the core idea", "Apply it in a small project"],
        prerequisites: ["None"],
        tools: ["A web browser"],
        formatMix: "Mostly text with some short videos",
        estimatedDuration: "About 2 sections, 4 lessons, 1 hour (estimate)",
        capstone: "Build a small sample project",
        assessmentApproach: "A quiz and assignment per section, plus the capstone",
        assumptions: ["Learners study on mobile"],
        questions: [],
      };
    case "blueprint":
      return {
        sections: [1, 2].map((s) => ({
          title: s === 1 ? "Welcome and foundations" : "Core skills and project",
          outcome: `Section ${s} sample outcome`,
          lessons: [1, 2].map((l) => ({
            title: `Lesson ${s}.${l} (sample)`,
            concept: "One main concept",
            objective: "Learners can do one measurable thing",
            prerequisite: "",
            format: l === 2 ? "text+video" : "text",
            estimatedMinutes: 10,
            practicePrompt: "Try it yourself.",
            resources: ["Worksheet"],
          })),
          activity: "Short practice task",
          materials: ["Worksheet"],
          estimatedMinutes: 25,
          handoff: "Prepares learners for the next section",
        })),
      };
    case "lesson":
      return {
        body: `## Sample lesson text\n\nThis is placeholder lesson content generated in mock mode (#${counter}).\n\n### Steps\n\n1. Read the explanation.\n2. Try the activity.\n\n### Activity\n\nWrite down one example from your own work.`,
        keyTerms: [{ term: "Sample term", definition: "A placeholder definition." }],
        recap: ["One sample takeaway"],
        knowledgeCheck: [
          { question: "Which option is correct?", options: ["A", "B"], answer: "A", explanation: "A is the sample answer." },
        ],
        sourceNotes: [],
        needsConfirmation: counter % 2 === 0 ? ["Sample fact to confirm"] : [],
      };
    case "assessment":
      return {
        quiz: [{ question: "Sample quiz question?", options: ["Yes", "No"], answer: "Yes", explanation: "Sample explanation." }],
        assignment: { title: "Sample assignment", instructions: "Do the sample task.", rubric },
      };
    case "capstone":
      return {
        title: "Sample capstone",
        brief: "Build the sample project and submit it.",
        rubric,
        outcomesAssessed: ["Apply it in a small project"],
      };
  }
}
