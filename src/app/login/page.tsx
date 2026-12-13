import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { login } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

export default async function LoginPage() {
  if (await getUser()) redirect("/");
  if ((await db.user.count()) === 0) redirect("/setup");
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="card w-full max-w-sm">
        <h1 className="text-xl font-semibold">DWC Course Builder</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in with your DWC team account.</p>
        <ActionForm action={login} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required autoComplete="email" />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input className="input" id="password" name="password" type="password" required autoComplete="current-password" />
          </div>
          <SubmitButton pending="Signing in...">Sign in</SubmitButton>
        </ActionForm>
      </div>
    </main>
  );
}
