import type { FullCourse } from "@/lib/course";
import { approveBlueprint, deleteLesson, moveLesson, reviseBlueprint, updateLessonPlan } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { FormatBadge } from "@/components/StageBadge";

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);

export function minutesLabel(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function BlueprintStage({ course }: { course: FullCourse }) {
  const lessons = course.sections.flatMap((s) => s.lessons);
  const lessonMinutes = lessons.reduce((n, l) => n + l.estimatedMinutes, 0);
  return (
    <div>
      <h2 className="text-lg font-semibold">Review the blueprint</h2>
      <p className="mt-1 text-sm text-slate-600">
        {course.sections.length} sections, {lessons.length} lessons, about {minutesLabel(lessonMinutes)} of lesson time
        (estimated from the lesson plan). Edit, reorder or remove lessons, or ask for changes. Lessons are written only after you approve.
      </p>

      <div className="mt-4 space-y-4">
        {course.sections.map((s) => (
          <section key={s.id} className="card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold">{s.order}. {s.title}</h3>
                <p className="mt-1 text-sm text-slate-700"><span className="font-medium">Outcome:</span> {s.outcome}</p>
              </div>
              <span className="whitespace-nowrap text-sm text-slate-500">~{minutesLabel(s.estimatedMinutes)}</span>
            </div>
            <ol className="mt-3 divide-y divide-slate-100 border-y border-slate-100">
              {s.lessons.map((l, i) => (
                <li key={l.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-sm">
                      <div className="font-medium">{s.order}.{l.order} {l.title}</div>
                      <div className="text-slate-600">{l.objective}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <FormatBadge format={l.format} />
                        <span>~{l.estimatedMinutes} min</span>
                        {l.prerequisite && <span>Needs: {l.prerequisite}</span>}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <form action={moveLesson}>
                        <input type="hidden" name="lessonId" value={l.id} /><input type="hidden" name="dir" value="up" />
                        <button className="btn-secondary px-2" disabled={i === 0} aria-label="Move up">↑</button>
                      </form>
                      <form action={moveLesson}>
                        <input type="hidden" name="lessonId" value={l.id} /><input type="hidden" name="dir" value="down" />
                        <button className="btn-secondary px-2" disabled={i === s.lessons.length - 1} aria-label="Move down">↓</button>
                      </form>
                      <form action={deleteLesson}>
                        <input type="hidden" name="lessonId" value={l.id} />
                        <button className="btn-danger px-2" aria-label="Remove lesson">✕</button>
                      </form>
                    </div>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs text-emerald-700">Edit lesson plan</summary>
                    <ActionForm action={updateLessonPlan} className="mt-2 grid gap-3 sm:grid-cols-2">
                      <input type="hidden" name="lessonId" value={l.id} />
                      <div className="sm:col-span-2"><label className="label">Title</label><input className="input" name="title" defaultValue={l.title} /></div>
                      <div className="sm:col-span-2"><label className="label">Objective</label><input className="input" name="objective" defaultValue={l.objective} /></div>
                      <div>
                        <label className="label">Format</label>
                        <select className="input" name="format" defaultValue={l.format}>
                          <option value="text">Text</option><option value="video">Video</option><option value="text+video">Text + video</option>
                        </select>
                      </div>
                      <div><label className="label">Minutes (estimate)</label><input className="input" name="estimatedMinutes" type="number" min={1} defaultValue={l.estimatedMinutes} /></div>
                      <div><SubmitButton className="btn-secondary" pending="Saving...">Save</SubmitButton></div>
                    </ActionForm>
                  </details>
                </li>
              ))}
            </ol>
            <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
              <div><span className="font-medium">Practice:</span> {s.activity}</div>
              {list(s.materials).length > 0 && <div><span className="font-medium">Materials:</span> {list(s.materials).join(", ")}</div>}
              <div className="sm:col-span-2 text-slate-500"><span className="font-medium">Leads into next:</span> {s.handoff}</div>
            </div>
          </section>
        ))}
      </div>

      <ActionForm action={reviseBlueprint} className="card mt-6">
        <input type="hidden" name="courseId" value={course.id} />
        <label className="label" htmlFor="feedback">Ask for changes to the whole blueprint</label>
        <textarea className="input" id="feedback" name="feedback" rows={2}
          placeholder="e.g. Add a section on pricing, and make the lessons shorter" />
        <p className="mt-1 text-xs text-slate-500">This rewrites the blueprint, replacing manual edits.</p>
        <div className="mt-3"><SubmitButton className="btn-secondary" pending="Revising the blueprint...">Revise blueprint</SubmitButton></div>
      </ActionForm>

      <form action={approveBlueprint} className="mt-6 rounded-lg border border-emerald-300 bg-emerald-50 p-4">
        <input type="hidden" name="courseId" value={course.id} />
        <p className="text-sm text-emerald-900">
          Approving locks the structure and starts writing every lesson in full, then section assessments and the capstone.
        </p>
        <button className="btn mt-3" type="submit">Approve blueprint and start writing</button>
      </form>
    </div>
  );
}
