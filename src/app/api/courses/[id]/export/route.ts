import { NextResponse, type NextRequest } from "next/server";
import { getUser } from "@/lib/auth";
import { loadCourse } from "@/lib/course";
import { courseDocx, courseMarkdown } from "@/lib/export";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/courses/[id]/export">) {
  if (!(await getUser())) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  const { id } = await ctx.params;
  const course = await loadCourse(id);
  if (!course?.brief) return NextResponse.json({ error: "Course not found" }, { status: 404 });

  const slug = (course.brief.title || "course").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || "course";
  if (req.nextUrl.searchParams.get("format") === "docx") {
    const buf = await courseDocx(course);
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${slug}.docx"`,
      },
    });
  }
  return new NextResponse(courseMarkdown(course), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}.md"` },
  });
}
