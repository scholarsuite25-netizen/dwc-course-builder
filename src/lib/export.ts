import "server-only";
import { marked, type Token, type Tokens } from "marked";
import { Document, HeadingLevel, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType } from "docx";
import type { FullCourse } from "./course";
import type { AssessmentOut, CapstoneOut, LessonOut } from "./ai/schemas";

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
const STATUS: Record<string, string> = {
  planned: "Not written yet",
  writing: "Not written yet",
  draft: "Draft",
  needs_confirmation: "Draft - needs confirmation",
  verified: "Verified by team",
};
const FORMAT: Record<string, string> = {
  text: "Text lesson",
  video: "Video lesson (no video rendered yet)",
  "text+video": "Text lesson + video (no video rendered yet)",
};

/** The whole course as one Markdown document. */
export function courseMarkdown(c: FullCourse): string {
  const b = c.brief!;
  const out: string[] = [];
  out.push(`# ${b.title}`, `*${b.subtitle}*`, "");
  out.push(`> Generated with DWC Course Builder. Status labels show what is draft and what the team has verified. No video has been rendered.`, "");
  out.push("## Course brief", "");
  out.push(`- **Audience:** ${b.audience}`, `- **Prior knowledge:** ${b.priorKnowledge}`, `- **Level:** ${b.level}`, `- **Language:** ${b.language}`);
  out.push(`- **Format:** ${b.formatMix}`, `- **Estimated size:** ${b.estimatedDuration}`, `- **Assessment:** ${b.assessmentApproach}`, "");
  out.push("### Course outcomes", ...list(b.outcomes).map((o) => `- ${o}`), "");
  if (list(b.prerequisites).length) out.push("### Prerequisites", ...list(b.prerequisites).map((o) => `- ${o}`), "");
  if (list(b.tools).length) out.push("### Tools", ...list(b.tools).map((o) => `- ${o}`), "");

  for (const s of c.sections) {
    out.push(`## Section ${s.order}: ${s.title}`, "", `**Outcome:** ${s.outcome}`, "");
    for (const l of s.lessons) {
      out.push(`### ${s.order}.${l.order} ${l.title}`, "");
      out.push(`*${FORMAT[l.format] ?? l.format} · ${STATUS[l.status] ?? l.status} · about ${l.estimatedMinutes} min (estimate)*`, "");
      out.push(`**Objective:** ${l.objective}`, "");
      if (!l.body) {
        out.push("_This lesson has not been written yet._", "");
        continue;
      }
      out.push(l.body.replace(/^(#{1,3}) /gm, "#### "), "");
      const terms = (l.keyTerms ?? []) as LessonOut["keyTerms"];
      if (terms.length) out.push("**Key terms**", "", ...terms.map((t) => `- **${t.term}:** ${t.definition}`), "");
      const recap = list(l.recap);
      if (recap.length) out.push("**Key takeaways**", "", ...recap.map((r) => `- ${r}`), "");
      const checks = (l.knowledgeCheck ?? []) as LessonOut["knowledgeCheck"];
      if (checks.length) {
        out.push("**Knowledge check**", "");
        checks.forEach((q, i) => {
          out.push(`${i + 1}. ${q.question}`, ...q.options.map((o) => `   - ${o}`), `   - *Answer:* ${q.answer}. ${q.explanation}`);
        });
        out.push("");
      }
      const confirm = list(l.needsConfirmation);
      if (confirm.length) out.push("**To confirm before publishing**", "", ...confirm.map((x) => `- ${x}`), "");
      const sources = list(l.sourceNotes);
      if (sources.length) out.push("**Source notes**", "", ...sources.map((x) => `- ${x}`), "");
    }
    const a = s.assessment as AssessmentOut | null;
    if (a) {
      out.push(`### Section ${s.order} assessment (draft)`, "", "**Quiz**", "");
      a.quiz.forEach((q, i) => out.push(`${i + 1}. ${q.question}`, ...q.options.map((o) => `   - ${o}`), `   - *Answer:* ${q.answer}. ${q.explanation}`));
      out.push("", `**Assignment: ${a.assignment.title}**`, "", a.assignment.instructions, "", rubricMd(a.assignment.rubric), "");
    }
  }
  const cap = c.capstone as CapstoneOut | null;
  if (cap) {
    out.push(`## Capstone: ${cap.title} (draft)`, "", cap.brief, "", `**Outcomes assessed:** ${cap.outcomesAssessed.join("; ")}`, "", rubricMd(cap.rubric), "");
  }
  return out.join("\n");
}

function rubricMd(rows: AssessmentOut["assignment"]["rubric"]) {
  return [
    "| Criterion | Excellent | Adequate | Needs work |",
    "| --- | --- | --- | --- |",
    ...rows.map((r) => `| ${[r.criterion, r.excellent, r.adequate, r.needsWork].map((x) => x.replace(/\|/g, "/")).join(" | ")} |`),
  ].join("\n");
}

// ---------- Markdown -> Word ----------

function runs(tokens: Token[] | undefined, style: { bold?: boolean; italics?: boolean } = {}): TextRun[] {
  if (!tokens) return [];
  return tokens.flatMap((t): TextRun[] => {
    switch (t.type) {
      case "strong":
        return runs((t as Tokens.Strong).tokens, { ...style, bold: true });
      case "em":
        return runs((t as Tokens.Em).tokens, { ...style, italics: true });
      case "codespan":
        return [new TextRun({ text: (t as Tokens.Codespan).text, font: "Consolas", ...style })];
      case "link":
        return runs((t as Tokens.Link).tokens, style);
      case "br":
        return [new TextRun({ text: "", break: 1 })];
      default:
        if ("tokens" in t && Array.isArray(t.tokens)) return runs(t.tokens as Token[], style);
        return [new TextRun({ text: decode("text" in t ? String(t.text) : t.raw), ...style })];
    }
  });
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");

const HEADINGS = [HeadingLevel.TITLE, HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6];

function blocks(tokens: Token[], depth = 0): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = [];
  for (const t of tokens) {
    switch (t.type) {
      case "heading": {
        const h = t as Tokens.Heading;
        out.push(new Paragraph({ heading: HEADINGS[Math.min(h.depth, 6)], children: runs(h.tokens) }));
        break;
      }
      case "paragraph":
        out.push(new Paragraph({ children: runs((t as Tokens.Paragraph).tokens), spacing: { after: 120 } }));
        break;
      case "list": {
        const l = t as Tokens.List;
        l.items.forEach((item, i) => {
          const [first, ...rest] = item.tokens;
          const inline = first && "tokens" in first ? runs(first.tokens as Token[]) : runs([first]);
          out.push(
            new Paragraph({
              children: l.ordered ? [new TextRun(`${(Number(l.start) || 1) + i}. `), ...inline] : inline,
              bullet: l.ordered ? undefined : { level: Math.min(depth, 8) },
              indent: l.ordered ? { left: 360 * (depth + 1) } : undefined,
            }),
          );
          out.push(...blocks(rest, depth + 1));
        });
        break;
      }
      case "blockquote":
        out.push(...blocks((t as Tokens.Blockquote).tokens, depth));
        break;
      case "code":
        for (const line of (t as Tokens.Code).text.split("\n")) {
          out.push(new Paragraph({ children: [new TextRun({ text: line, font: "Consolas", size: 18 })] }));
        }
        break;
      case "table": {
        const tb = t as Tokens.Table;
        const row = (cells: Tokens.TableCell[], header = false) =>
          new TableRow({ children: cells.map((c) => new TableCell({ children: [new Paragraph({ children: runs(c.tokens, header ? { bold: true } : {}) })] })) });
        out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [row(tb.header, true), ...tb.rows.map((r) => row(r))] }));
        out.push(new Paragraph(""));
        break;
      }
      case "hr":
        out.push(new Paragraph({ thematicBreak: true }));
        break;
      case "space":
        break;
      default:
        if (t.raw.trim()) out.push(new Paragraph(decode(t.raw.trim())));
    }
  }
  return out;
}

export async function courseDocx(c: FullCourse): Promise<Buffer> {
  const md = courseMarkdown(c);
  const doc = new Document({
    creator: "DWC Course Builder",
    title: c.brief?.title ?? "Course",
    sections: [{ children: blocks(marked.lexer(md)) }],
  });
  return Packer.toBuffer(doc);
}
