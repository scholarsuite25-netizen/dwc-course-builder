import Link from "next/link";
import type { FullCourse } from "@/lib/course";
import { FormatBadge, LessonBadge } from "@/components/StageBadge";
import type { AssessmentOut, CapstoneOut } from "@/lib/ai/schemas";

function Rubric({ rows }: { rows: AssessmentOut["assignment"]["rubric"] }) {
  return (
    <table className="mt-2 w-full border-collapse text-xs">
      <thead><tr className="bg-slate-50">{["Criterion", "Excellent", "Adequate", "Needs work"].map((h) => <th key={h} className="border border-slate-200 px-2 py-1 text-left">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{[r.criterion, r.excellent, r.adequate, r.needsWork].map((c, j) => <td key={j} className="border border-slate-200 px-2 py-1 align-top">{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function CourseContents({ course }: { course: FullCourse }) {
  const capstone = course.capstone as CapstoneOut | null;
  return (
    <div className="mt-6 space-y-4">
      {course.sections.map((s) => {
        const a = s.assessment as AssessmentOut | null;
        return (
          <section key={s.id} className="card">
            <h3 className="font-semibold">{s.order}. {s.title}</h3>
            <ol className="mt-3 divide-y divide-slate-100">
              {s.lessons.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  {l.body ? (
                    <Link href={`/courses/${course.id}/lessons/${l.id}`} className="font-medium text-emerald-800 hover:underline">
                      {s.order}.{l.order} {l.title}
                    </Link>
                  ) : (
                    <span className="text-slate-600">{s.order}.{l.order} {l.title}</span>
                  )}
                  <span className="flex shrink-0 gap-2"><FormatBadge format={l.format} /><LessonBadge status={l.status} /></span>
                </li>
              ))}
            </ol>
            {a ? (
              <details className="mt-3 rounded-md bg-slate-50 p-3 text-sm">
                <summary className="cursor-pointer font-medium">Section assessment: quiz ({a.quiz.length}) and assignment (draft)</summary>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  {a.quiz.map((q, i) => (
                    <li key={i}>
                      {q.question}
                      <ul className="list-[lower-alpha] pl-5 text-slate-600">{q.options.map((o, j) => <li key={j}>{o}{o === q.answer && " ✓"}</li>)}</ul>
                      <div className="text-xs text-slate-500">Why: {q.explanation}</div>
                    </li>
                  ))}
                </ol>
                <div className="mt-3 font-medium">{a.assignment.title}</div>
                <p className="whitespace-pre-wrap text-slate-700">{a.assignment.instructions}</p>
                <Rubric rows={a.assignment.rubric} />
              </details>
            ) : (
              <p className="mt-3 text-xs text-slate-500">Section assessment: not written yet.</p>
            )}
          </section>
        );
      })}
      {capstone && (
        <section className="card text-sm">
          <h3 className="font-semibold">Capstone: {capstone.title} <span className="badge ml-2 bg-sky-100 text-sky-800">Draft</span></h3>
          <p className="mt-2 whitespace-pre-wrap text-slate-700">{capstone.brief}</p>
          <p className="mt-2 text-slate-600"><span className="font-medium">Assesses:</span> {capstone.outcomesAssessed.join("; ")}</p>
          <Rubric rows={capstone.rubric} />
        </section>
      )}
    </div>
  );
}
