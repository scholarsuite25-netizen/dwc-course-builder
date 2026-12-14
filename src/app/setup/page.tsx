import { redirect } from "next/navigation";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { createFirstAdmin } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

// First-run setup: only available while no accounts exist.
export default async function SetupPage() {
  await connection(); // render per request: the user count changes
  if ((await db.user.count()) > 0) redirect("/login");
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card w-full max-w-sm">
        <h1 className="text-xl font-semibold">Set up DWC Course Builder</h1>
        <p className="mt-1 text-sm text-slate-600">Create the first admin account. This page disappears once it exists.</p>
        <ActionForm action={createFirstAdmin} className="mt-6 space-y-4">
          <div><label className="label" htmlFor="name">Your name</label><input className="input" id="name" name="name" required /></div>
          <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" required /></div>
          <div>
            <label className="label" htmlFor="password">Password (at least 10 characters)</label>
            <input className="input" id="password" name="password" type="password" minLength={10} required autoComplete="new-password" />
          </div>
          <SubmitButton pending="Creating...">Create admin account</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
