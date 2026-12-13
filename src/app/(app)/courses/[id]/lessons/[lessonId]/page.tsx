import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import { saveLesson } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";
import { FormatBadge, LessonBadge } from "@/components/StageBadge";
import type { LessonOut } from "@/lib/ai/schemas";

export default async function LessonPage({ params }: PageProps<"/courses/[id]/lessons/[lessonId]">) {
  await requireUser();
  const { id, lessonId } = await params;
  const lesson = await db.lesson.findUnique({ where: { id: lessonId }, include: { section: true } });
  if (!lesson || lesson.section.courseId !== id) notFound();

  const keyTerms = (lesson.keyTerms ?? []) as LessonOut["keyTerms"];
  const recap = (lesson.recap ?? []) as string[];
  const checks = (lesson.knowledgeCheck ?? []) as LessonOut["knowledgeCheck"];
  const sources = (lesson.sourceNotes ?? []) as string[];
  const confirm = (lesson.needsConfirmation ?? []) as string[];
  const siblings = await db.lesson.findMany({
    where: { section: { courseId: id } },
    orderBy: [{ section: { order: "asc" } }, { order: "asc" }],
    select: { id: true, body: true },
  });
  const idx = siblings.findIndex((s) => s.id === lesson.id);
  const prev = siblings.slice(0, idx).reverse().find((s) => s.body);
  const next = siblings.slice(idx + 1).find((s) => s.body);

  return (
    <div>
      <Link href={`/courses/${id}`} className="text-sm text-slate-500 hover:underline">← Back to course</Link>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500">
        Section {lesson.section.order}: {lesson.section.title} <FormatBadge format={lesson.format} /> <LessonBadge status={lesson.status} />
      </div>
      <h1 className="mt-1 text-2xl font-semibold">{lesson.section.order}.{lesson.order} {lesson.title}</h1>
      <p className="mt-1 text-slate-700"><span className="font-medium">Objective:</span> {lesson.objective}</p>

      {confirm.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="font-medium">Confirm before publishing</div>
          <ul className="mt-1 list-disc pl-5">{confirm.map((c, i) => <li key={i}>{c}</li>)}</ul>
        </div>
      )}

      {!lesson.body ? (
        <div className="card mt-6 text-sm text-slate-600">This lesson hasn&apos;t been written yet.</div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
          <article className="card">
            <div className="prose-lesson" dangerouslySetInnerHTML={{ __html: renderMarkdown(lesson.body) }} />
            {lesson.practicePrompt && (
              <div className="mt-6 rounded-md bg-emerald-50 p-3 text-sm"><span className="font-medium">Practice:</span> {lesson.practicePrompt}</div>
            )}
          </article>
          <aside className="space-y-4 text-sm">
            {keyTerms.length > 0 && (
              <div className="card"><h2 className="font-semibold">Key terms</h2>
                <dl className="mt-2 space-y-2">{keyTerms.map((k, i) => <div key={i}><dt className="font-medium">{k.term}</dt><dd className="text-slate-700">{k.definition}</dd></div>)}</dl>
              </div>
            )}
            {recap.length > 0 && (
              <div className="card"><h2 className="font-semibold">Key takeaways</h2><ul className="mt-2 list-disc pl-5">{recap.map((r, i) => <li key={i}>{r}</li>)}</ul></div>
            )}
            {checks.length > 0 && (
              <div className="card"><h2 className="font-semibold">Knowledge check</h2>
                <ol className="mt-2 list-decimal space-y-2 pl-5">
                  {checks.map((q, i) => (
                    <li key={i}>{q.question}
                      <ul className="list-[lower-alpha] pl-5 text-slate-600">{q.options.map((o, j) => <li key={j}>{o}{o === q.answer && " ✓"}</li>)}</ul>
                      <div className="text-xs text-slate-500">Why: {q.explanation}</div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            {sources.length > 0 && (
              <div className="card"><h2 className="font-semibold">Source notes</h2><ul className="mt-2 list-disc pl-5">{sources.map((s, i) => <li key={i}>{s}</li>)}</ul></div>
            )}
          </aside>
        </div>
      )}

      {lesson.body && (
        <details className="card mt-6">
          <summary className="cursor-pointer font-medium">Edit lesson</summary>
          <ActionForm action={saveLesson} className="mt-4 space-y-4">
            <input type="hidden" name="lessonId" value={lesson.id} />
            <div><label className="label" htmlFor="title">Title</label><input className="input" id="title" name="title" defaultValue={lesson.title} /></div>
            <div>
              <label className="label" htmlFor="body">Lesson text (Markdown)</label>
              <textarea className="input font-mono" id="body" name="body" rows={24} defaultValue={lesson.body} />
            </div>
            <div>
              <label className="label" htmlFor="status">Status</label>
              <select className="input max-w-xs" id="status" name="status" defaultValue={lesson.status}>
                <option value="draft">Draft</option>
                <option value="needs_confirmation">Needs confirmation</option>
                <option value="verified">Verified by team</option>
              </select>
            </div>
            <SubmitButton pending="Saving...">Save lesson</SubmitButton>
          </ActionForm>
        </details>
      )}

      <div className="mt-6 flex justify-between text-sm">
        {prev ? <Link className="text-emerald-800 hover:underline" href={`/courses/${id}/lessons/${prev.id}`}>← Previous lesson</Link> : <span />}
        {next ? <Link className="text-emerald-800 hover:underline" href={`/courses/${id}/lessons/${next.id}`}>Next lesson →</Link> : <span />}
      </div>
    </div>
  );
}
