import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadCourse, writingProgress, STAGES } from "@/lib/course";
import { deleteCourse } from "@/app/actions";
import { ConceptsStage } from "@/components/stages/Concepts";
import { BriefStage } from "@/components/stages/Brief";
import { BlueprintStage } from "@/components/stages/Blueprint";
import { CourseContents } from "@/components/stages/Contents";
import { WritingRunner } from "@/components/WritingRunner";

const STEP_LABELS = ["Concepts", "Brief", "Blueprint", "Writing", "Done"];

export const maxDuration = 300; // writing one lesson can take a couple of minutes

export default async function CoursePage({ params }: PageProps<"/courses/[id]">) {
  await requireUser();
  const { id } = await params;
  const course = await loadCourse(id);
  if (!course) notFound();
  const stageIndex = STAGES.indexOf(course.stage as (typeof STAGES)[number]);
  const writingOrDone = course.stage === "writing" || course.stage === "done";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/" className="text-sm text-slate-500 hover:underline">← Courses</Link>
          <h1 className="mt-1 text-2xl font-semibold">{course.title ?? "Untitled course"}</h1>
          {course.brief?.subtitle && <p className="text-slate-600">{course.brief.subtitle}</p>}
          <p className="mt-1 text-sm text-slate-500">Idea: {course.idea}</p>
        </div>
        {writingOrDone && (
          <div className="flex gap-2">
            <a className="btn-secondary" href={`/api/courses/${course.id}/export?format=docx`}>Download Word</a>
            <a className="btn-secondary" href={`/api/courses/${course.id}/export?format=md`}>Download Markdown</a>
          </div>
        )}
      </div>

      <ol className="mt-6 flex flex-wrap gap-2 text-sm">
        {STEP_LABELS.map((label, i) => (
          <li key={label} className={`badge px-3 py-1 ${i < stageIndex ? "bg-emerald-100 text-emerald-800" : i === stageIndex ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-500"}`}>
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      <div className="mt-6">
        {course.stage === "concepts" && <ConceptsStage course={course} />}
        {course.stage === "brief" && course.brief && <BriefStage course={course} />}
        {course.stage === "blueprint" && <BlueprintStage course={course} />}
        {writingOrDone && (
          <>
            <WritingRunner courseId={course.id} initial={await writingProgress(course.id)} />
            <CourseContents course={course} />
          </>
        )}
      </div>

      <details className="mt-12 border-t border-slate-200 pt-4 text-sm">
        <summary className="cursor-pointer text-slate-500">Delete course</summary>
        <form action={deleteCourse} className="mt-2">
          <input type="hidden" name="courseId" value={course.id} />
          <p className="text-slate-600">This permanently deletes the course and everything written for it.</p>
          <button className="btn-danger mt-2" type="submit">Yes, delete this course</button>
        </form>
      </details>
    </div>
  );
}
