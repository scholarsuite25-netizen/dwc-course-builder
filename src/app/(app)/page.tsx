import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { StageBadge } from "@/components/StageBadge";

export default async function CoursesPage() {
  await requireUser();
  const courses = await db.course.findMany({
    orderBy: { updatedAt: "desc" },
    include: { owner: { select: { name: true } }, sections: { include: { _count: { select: { lessons: true } } } } },
  });
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Courses</h1>
        <Link href="/courses/new" className="btn">New course</Link>
      </div>
      {courses.length === 0 ? (
        <div className="card mt-6 text-sm text-slate-600">
          No courses yet. Start with an idea and the builder will suggest three course concepts.
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {courses.map((c) => {
            const lessons = c.sections.reduce((n, s) => n + s._count.lessons, 0);
            return (
              <li key={c.id}>
                <Link href={`/courses/${c.id}`} className="card block hover:border-emerald-400">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="font-medium">{c.title ?? c.idea.slice(0, 90)}</div>
                      <div className="mt-1 text-sm text-slate-500">
                        {c.owner.name} · updated {c.updatedAt.toLocaleDateString("en-GB")}
                        {lessons > 0 && ` · ${c.sections.length} sections, ${lessons} lessons`}
                      </div>
                    </div>
                    <StageBadge stage={c.stage} />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
