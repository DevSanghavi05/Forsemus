import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Submit } from "@/app/components/app/forms";
import { postRequest } from "@/app/actions";
import { requireSchool } from "@/lib/session";

export const metadata: Metadata = { title: "Post a need · Forsemus" };

/* "We need 30 calculators" from the home page becomes item "calculators", quantity 30. */
function parse(raw: string) {
  const text = raw.trim().slice(0, 120);
  const m = text.match(/(\d{1,5})\s+(.+)/);
  if (!m) return { item: text.replace(/^(we need|our .*? needs|anyone have|spare)\s+/i, "").replace(/\?$/, ""), quantity: "" };
  return { item: m[2].replace(/\?$/, "").replace(/^(spare|extra)\s+/i, ""), quantity: m[1] };
}

export default async function Post({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const raw = (await searchParams).item ?? "";
  const v = await requireSchool(`/post${raw ? `?item=${encodeURIComponent(raw)}` : ""}`);
  const pre = parse(raw);
  const verified = v.school.status === "verified";

  return (
    <section className="fa-page fa-narrow">
      <h1 className="fa-h1">Post a need</h1>
      <p className="fa-sub">For {v.school.name}. Schools nearby see it the moment you post.</p>
      {!verified && (
        <div className="fa-callout">
          <b>Your school is still being verified.</b>
          <p>You can post as soon as it is. <Link className="ng-link" href="/dashboard">See the status</Link></p>
        </div>
      )}
      <div className="fa-panel">
        <ActionForm action={postRequest} className="fa-form">
          <fieldset disabled={!verified} className="fa-group">
            <legend className="sr-only">Request</legend>
            <label className="fa-field">
              <span>What does the class need?</span>
              <input name="item" required maxLength={120} defaultValue={pre.item} placeholder="Graphing calculators" autoFocus={!pre.item} />
            </label>
            <div className="fa-two">
              <label className="fa-field"><span>How many?</span><input name="quantity" type="number" min={1} max={10000} required defaultValue={pre.quantity} inputMode="numeric" placeholder="30" /></label>
              <label className="fa-field"><span>For which class?</span><input name="for" required maxLength={80} placeholder="Room 12, Grade 8 math" /></label>
            </div>
            <label className="fa-field">
              <span>Anything else? <em>Optional</em></span>
              <textarea name="note" rows={3} maxLength={600} placeholder="Any model works. Used is fine." />
            </label>
            <Submit pending="Posting…" disabled={!verified}>Post it</Submit>
          </fieldset>
        </ActionForm>
      </div>
      <p className="fa-fine">Requests are for a class or the whole school, never one person. Your shipping address stays private until a school says yes.</p>
    </section>
  );
}
