"use client";

import { createContext, startTransition, useActionState, useContext, useState, type ReactNode } from "react";
import type { ActionState } from "@/app/actions";

type Pending = { pending: boolean; submitter: string | null };
const PendingContext = createContext<Pending>({ pending: false, submitter: null });

export function SubmitButton({
  children,
  pending,
  className = "btn",
  name,
  value,
}: {
  children: ReactNode;
  pending?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const status = useContext(PendingContext);
  const mine = !name || status.submitter === `${name}=${value}`;
  return (
    <button type="submit" className={className} disabled={status.pending} name={name} value={value}>
      {status.pending && mine ? (
        <>
          <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" />
          {pending ?? "Working..."}
        </>
      ) : (
        children
      )}
    </button>
  );
}

/**
 * A form bound to a server action that returns { error } or { ok }.
 * Submits without React's automatic form reset, so typed text survives an error.
 */
export function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [submitter, setSubmitter] = useState<string | null>(null);
  return (
    <PendingContext.Provider value={{ pending, submitter }}>
      <form
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return;
          const btn = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          setSubmitter(btn?.name ? `${btn.name}=${btn.value}` : null);
          const fd = new FormData(e.currentTarget, btn);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
        {state?.error && <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}
        {state?.ok && <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
      </form>
    </PendingContext.Provider>
  );
}
