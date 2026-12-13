const LABELS: Record<string, [string, string]> = {
  concepts: ["Choosing a concept", "bg-amber-100 text-amber-800"],
  brief: ["Confirming the brief", "bg-amber-100 text-amber-800"],
  blueprint: ["Reviewing the blueprint", "bg-sky-100 text-sky-800"],
  writing: ["Writing lessons", "bg-violet-100 text-violet-800"],
  done: ["Text course drafted", "bg-emerald-100 text-emerald-800"],
};

export function StageBadge({ stage }: { stage: string }) {
  const [label, cls] = LABELS[stage] ?? [stage, "bg-slate-100 text-slate-700"];
  return <span className={`badge ${cls}`}>{label}</span>;
}

const LESSON: Record<string, [string, string]> = {
  planned: ["Planned", "bg-slate-100 text-slate-600"],
  writing: ["Writing...", "bg-violet-100 text-violet-800"],
  draft: ["Draft", "bg-sky-100 text-sky-800"],
  needs_confirmation: ["Needs confirmation", "bg-amber-100 text-amber-800"],
  verified: ["Verified by team", "bg-emerald-100 text-emerald-800"],
};

export function LessonBadge({ status }: { status: string }) {
  const [label, cls] = LESSON[status] ?? [status, "bg-slate-100 text-slate-700"];
  return <span className={`badge ${cls}`}>{label}</span>;
}

/** Honesty rule: label what each deliverable actually is. */
export function FormatBadge({ format }: { format: string }) {
  const label = format === "text" ? "Text lesson" : format === "video" ? "Video lesson (script in Phase 2)" : "Text + video (video in Phase 2)";
  return <span className="badge bg-slate-100 text-slate-600">{label}</span>;
}
