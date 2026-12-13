import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { addTeamMember } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

export default async function TeamPage() {
  await requireAdmin();
  const users = await db.user.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">Team</h1>
      <ul className="card mt-6 divide-y divide-slate-100">
        {users.map((u) => (
          <li key={u.id} className="flex justify-between py-2 text-sm">
            <span>{u.name} <span className="text-slate-500">({u.email})</span></span>
            <span className="text-slate-500">{u.role}</span>
          </li>
        ))}
      </ul>
      <h2 className="mt-8 text-lg font-semibold">Add a team member</h2>
      <ActionForm action={addTeamMember} className="card mt-3 grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Name</label><input className="input" id="name" name="name" /></div>
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" required /></div>
        <div><label className="label" htmlFor="password">Temporary password</label><input className="input" id="password" name="password" type="text" minLength={10} required /></div>
        <div>
          <label className="label" htmlFor="role">Role</label>
          <select className="input" id="role" name="role"><option value="editor">Editor</option><option value="admin">Admin</option></select>
        </div>
        <div className="sm:col-span-2"><SubmitButton>Add member</SubmitButton></div>
      </ActionForm>
    </div>
  );
}
