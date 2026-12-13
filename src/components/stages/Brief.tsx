import type { FullCourse } from "@/lib/course";
import { backToConcepts, saveBrief } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]).join("\n") : "");

function Field({ name, label, value, rows, hint }: { name: string; label: string; value: string; rows?: number; hint?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {rows ? (
        <textarea className="input" id={name} name={name} rows={rows} defaultValue={value} />
      ) : (
        <input className="input" id={name} name={name} defaultValue={value} />
      )}
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function BriefStage({ course }: { course: FullCourse }) {
  const b = course.brief!;
  const chosen = course.concepts.find((c) => c.selected);
  const questions = Array.isArray(b.questions) ? (b.questions as string[]) : [];
  return (
    <div>
      <h2 className="text-lg font-semibold">Confirm the brief</h2>
      <p className="mt-1 text-sm text-slate-600">
        Built from {chosen ? `option ${chosen.option}, "${chosen.title}"` : "the chosen concept"}. Edit anything, then approve to build the blueprint.
      </p>
      {questions.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm">
          <div className="font-medium text-amber-900">Questions that affect the course</div>
          <ul className="mt-1 list-disc pl-5 text-amber-900">{questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
          <p className="mt-2 text-amber-800">Answer them by editing the fields below (or the assumptions), then approve.</p>
        </div>
      )}
      <ActionForm action={saveBrief} className="card mt-4 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="courseId" value={course.id} />
        <Field name="title" label="Course title" value={b.title} />
        <Field name="subtitle" label="Subtitle" value={b.subtitle} />
        <Field name="audience" label="Audience" value={b.audience} />
        <Field name="priorKnowledge" label="Prior knowledge" value={b.priorKnowledge} />
        <Field name="language" label="Language" value={b.language} />
        <Field name="level" label="Level" value={b.level} />
        <div className="sm:col-span-2"><Field name="outcomes" label="Measurable course outcomes (one per line)" value={list(b.outcomes)} rows={4} /></div>
        <Field name="prerequisites" label="Prerequisites (one per line)" value={list(b.prerequisites)} rows={3} />
        <Field name="tools" label="Required tools (one per line)" value={list(b.tools)} rows={3} />
        <Field name="formatMix" label="Text / video / resources mix" value={b.formatMix} rows={2} />
        <Field name="estimatedDuration" label="Estimated size and duration" value={b.estimatedDuration} rows={2} hint="An estimate until the lessons are written." />
        <Field name="capstone" label="Capstone or final project" value={b.capstone} rows={2} hint="Leave empty for no capstone." />
        <Field name="assessmentApproach" label="Assessment and completion" value={b.assessmentApproach} rows={2} />
        <Field name="assumptions" label="Assumptions (one per line)" value={list(b.assumptions)} rows={3} />
        <Field name="questions" label="Open questions (one per line)" value={questions.join("\n")} rows={3} hint="Clear these once answered." />
        <div className="flex flex-wrap gap-3 sm:col-span-2">
          <SubmitButton className="btn-secondary" name="intent" value="save" pending="Saving...">Save changes</SubmitButton>
          <SubmitButton name="intent" value="approve" pending="Building the blueprint (1-2 minutes)...">Approve brief and build blueprint</SubmitButton>
        </div>
      </ActionForm>
      <form action={backToConcepts} className="mt-4">
        <input type="hidden" name="courseId" value={course.id} />
        <button className="text-sm text-slate-500 underline" type="submit">Go back and choose a different concept</button>
      </form>
    </div>
  );
}
