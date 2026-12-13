"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { writeNext } from "@/app/actions";
import type { WriteProgress } from "@/lib/course";

/**
 * Writes the course one item at a time. Progress is saved after every item,
 * so closing the page is safe: "Continue" resumes at the next unfinished item.
 */
export function WritingRunner({ courseId, initial }: { courseId: string; initial: WriteProgress }) {
  const router = useRouter();
  const [progress, setProgress] = useState(initial);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [stopRequested, setStopRequested] = useState(false);
  const stopRef = useRef(false);

  async function run() {
    setRunning(true);
    setError(null);
    setStopRequested(false);
    stopRef.current = false;
    let p = progress;
    while (!p.done) {
      const res = await writeNext(courseId);
      if (res.progress) {
        p = res.progress;
        setProgress(p);
      }
      startTransition(() => router.refresh());
      if (res.error) {
        setError(res.error);
        break;
      }
      if (stopRef.current) break;
    }
    setRunning(false);
  }

  const pct = progress.total ? Math.round((progress.written / progress.total) * 100) : 0;
  return (
    <div className="card">
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm">
          <div className="font-medium">
            {progress.done ? "The text course is fully drafted." : `${progress.written} of ${progress.total} items written`}
          </div>
          {!progress.done && progress.next && (
            <div className="text-slate-600">{running ? "Now writing: " : "Next: "}{progress.next}</div>
          )}
        </div>
        {!progress.done &&
          (running ? (
            <button
              className="btn-secondary"
              disabled={stopRequested}
              onClick={() => {
                stopRef.current = true;
                setStopRequested(true);
              }}
            >
              {stopRequested ? "Stopping after this item..." : "Pause"}
            </button>
          ) : (
            <button className="btn" onClick={run}>{progress.written === 0 ? "Start writing" : "Continue"}</button>
          ))}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded bg-slate-100">
        <div className="h-full bg-emerald-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
      {running && <p className="mt-2 text-xs text-slate-500">Each lesson takes about a minute. You can leave this page; press Continue when you come back.</p>}
      {error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error} Press Continue to retry.</p>}
    </div>
  );
}
