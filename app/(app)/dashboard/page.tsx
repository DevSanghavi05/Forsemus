import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Submit } from "@/app/components/app/forms";
import { Empty, RequestRow } from "@/app/components/app/bits";
import { saveProfile, signOut } from "@/app/actions";
import { db } from "@/lib/db";
import { schoolGiving, schoolRequests } from "@/lib/core";
import { requireSchool } from "@/lib/session";

export const metadata: Metadata = { title: "Your school · Forsemus" };

export default async function Dashboard() {
  const v = await requireSchool("/dashboard");
  const d = await db();
  const [asked, giving] = await Promise.all([schoolRequests(d, v.school.id), schoolGiving(d, v.school.id)]);
  const active = asked.filter(r => r.status !== "delivered" && r.status !== "cancelled");
  const closed = asked.filter(r => r.status === "delivered" || r.status === "cancelled");
  const toShip = giving.filter(r => r.status === "matched");
  const verified = v.school.status === "verified";

  return (
    <section className="fa-page">
      <div className="fa-title-row">
        <div>
          <h1 className="fa-h1">{v.school.name}</h1>
          <p className="fa-sub fa-sub-tight">
            {[v.school.city, v.school.region].filter(Boolean).join(", ")}
            {" · "}
            {verified ? <span className="fa-ok">Verified</span> : v.school.status === "pending" ? "Waiting for verification" : "Not verified"}
          </p>
        </div>
        {verified && <Link href="/post" className="ng-btn">Post a need</Link>}
      </div>

      {v.school.status === "pending" && (
        <div className="fa-callout">
          <b>We are checking {v.school.verify_method === "domain" ? `that ${v.school.domain} belongs to a school` : `school code ${v.school.school_code}`}.</b>
          <p>It usually takes a day. We will email you when it is done. Until then you can look around, but not post or offer.</p>
        </div>
      )}
      {v.school.status === "rejected" && (
        <div className="fa-callout fa-callout-err">
          <b>We could not verify this school.</b>
          <p>If this is a mistake, reply to the email we sent and we will take another look.</p>
        </div>
      )}

      {toShip.length > 0 && (
        <div className="fa-block">
          <h2 className="fa-h2">Ready to ship <span className="fa-count">{toShip.length}</span></h2>
          <p className="fa-block-sub">You said yes to these. Open one for the address and the FedEx link.</p>
          <ul className="fa-list">{toShip.map(r => <RequestRow key={r.id} r={r} />)}</ul>
        </div>
      )}

      <div className="fa-block">
        <h2 className="fa-h2">Your requests</h2>
        {active.length ? (
          <ul className="fa-list">{active.map(r => <RequestRow key={r.id} r={r} show="giver" />)}</ul>
        ) : (
          <Empty
            title={closed.length ? "No open requests" : "Nothing requested yet"}
            body="Post what a class is missing. Schools nearby see it right away and can say yes."
            action={verified ? <Link href="/post" className="ng-link">Post a need</Link> : undefined}
          />
        )}
      </div>

      <div className="fa-block">
        <h2 className="fa-h2">Giving</h2>
        {giving.filter(r => r.status !== "matched").length ? (
          <ul className="fa-list">{giving.filter(r => r.status !== "matched").map(r => <RequestRow key={r.id} r={r} />)}</ul>
        ) : (
          <Empty
            title={toShip.length ? "Nothing shipped yet" : "You have not offered anything yet"}
            body="Have extra books, calculators or pencils? See what schools near you are asking for."
            action={<Link href="/requests" className="ng-link">See requests nearby</Link>}
          />
        )}
      </div>

      {closed.length > 0 && (
        <details className="fa-block fa-details">
          <summary className="fa-h2">Closed <span className="fa-count">{closed.length}</span></summary>
          <ul className="fa-list">{closed.map(r => <RequestRow key={r.id} r={r} show="giver" />)}</ul>
        </details>
      )}

      <div className="fa-block">
        <h2 className="fa-h2">You</h2>
        <ActionForm action={saveProfile} className="fa-form fa-inline">
          <label className="fa-field"><span>Name</span><input name="person" defaultValue={v.user.name ?? ""} required maxLength={80} /></label>
          <label className="fa-field"><span>Role</span><input name="role" defaultValue={v.user.role ?? ""} required maxLength={60} /></label>
          <Submit className="ng-btn ng-btn-soft" pending="Saving…">Save</Submit>
        </ActionForm>
        <form action={signOut} className="fa-fine">
          Signed in as {v.user.email}. <button type="submit" className="ng-link fa-linkbtn">Sign out</button>
        </form>
      </div>
    </section>
  );
}
