import type { FullCourse } from "@/lib/course";
import { chooseConcept, reviseConcepts } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

export function ConceptsStage({ course }: { course: FullCourse }) {
  const current = course.concepts.filter((c) => c.round === course.conceptRound);
  const older = course.concepts.filter((c) => c.round !== course.conceptRound);
  return (
    <div>
      <h2 className="text-lg font-semibold">Choose one of three concepts</h2>
      <p className="mt-1 text-sm text-slate-600">
        Nothing else is written until you pick one. Ask for a revision if none fits.
      </p>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {current.map((c) => (
          <div key={c.id} className="card flex flex-col">
            <div className="text-xs font-semibold uppercase text-emerald-700">Option {c.option}</div>
            <h3 className="mt-1 font-semibold">{c.title}</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="font-medium">Learners</dt><dd className="text-slate-700">{c.learners}</dd></div>
              <div><dt className="font-medium">Problem</dt><dd className="text-slate-700">{c.problem}</dd></div>
              <div><dt className="font-medium">Outcome</dt><dd className="text-slate-700">{c.outcome}</dd></div>
              <div><dt className="font-medium">Angle</dt><dd className="text-slate-700">{c.angle}</dd></div>
              <div>
                <dt className="font-medium">Outline</dt>
                <dd><ol className="list-decimal pl-5 text-slate-700">{list(c.outline).map((o, i) => <li key={i}>{o}</li>)}</ol></dd>
              </div>
              <div><dt className="font-medium">Format</dt><dd className="text-slate-700">{c.format}</dd></div>
              {list(c.assumptions).length > 0 && (
                <div>
                  <dt className="font-medium text-amber-800">To confirm</dt>
                  <dd><ul className="list-disc pl-5 text-amber-900">{list(c.assumptions).map((o, i) => <li key={i}>{o}</li>)}</ul></dd>
                </div>
              )}
            </dl>
            <ActionForm action={chooseConcept} className="mt-auto pt-4">
              <input type="hidden" name="courseId" value={course.id} />
              <input type="hidden" name="conceptId" value={c.id} />
              <textarea className="input mb-2" name="notes" rows={2} placeholder="Optional notes for the brief" />
              <SubmitButton pending="Writing the brief...">Choose option {c.option}</SubmitButton>
            </ActionForm>
          </div>
        ))}
      </div>

      <ActionForm action={reviseConcepts} className="card mt-6">
        <input type="hidden" name="courseId" value={course.id} />
        <label className="label" htmlFor="revision">None of these? Ask for a revision</label>
        <textarea className="input" id="revision" name="revision" rows={2}
          placeholder="e.g. Make all three shorter and aimed at university students" />
        <div className="mt-3"><SubmitButton className="btn-secondary" pending="Writing new concepts...">Get three new concepts</SubmitButton></div>
      </ActionForm>

      {older.length > 0 && (
        <details className="mt-6 text-sm text-slate-600">
          <summary className="cursor-pointer">Earlier concepts ({older.length})</summary>
          <ul className="mt-2 list-disc pl-5">{older.map((c) => <li key={c.id}>Round {c.round}, option {c.option}: {c.title}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
