import { requireUser } from "@/lib/auth";
import { createCourse } from "@/app/actions";
import { ActionForm, SubmitButton } from "@/components/forms";

export default async function NewCoursePage() {
  await requireUser();
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold">New course</h1>
      <p className="mt-1 text-sm text-slate-600">
        Describe the idea. The builder will suggest three different course concepts for you to choose from.
      </p>
      <ActionForm action={createCourse} className="card mt-6 space-y-4">
        <div>
          <label className="label" htmlFor="idea">Course idea</label>
          <textarea className="input" id="idea" name="idea" rows={4} required
            placeholder="e.g. Teach small business owners in Nigeria to sell on WhatsApp Business" />
        </div>
        <div>
          <label className="label" htmlFor="audience">Who is it for? (optional)</label>
          <input className="input" id="audience" name="audience" placeholder="e.g. Beginners with a smartphone" />
        </div>
        <div>
          <label className="label" htmlFor="language">Language</label>
          <input className="input" id="language" name="language" defaultValue="English" />
        </div>
        <div>
          <label className="label" htmlFor="context">DWC facts the builder should use (optional)</label>
          <textarea className="input" id="context" name="context" rows={3}
            placeholder="Prices, products, tools or examples that are true for DWC. The builder will not invent these." />
        </div>
        <SubmitButton pending="Writing three concepts (about a minute)...">Suggest three concepts</SubmitButton>
      </ActionForm>
    </div>
  );
}
