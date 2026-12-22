import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Submit } from "@/app/components/app/forms";
import { Empty, day } from "@/app/components/app/bits";
import { reviewAction } from "@/app/actions";
import { db } from "@/lib/db";
import { pendingSchools, stats } from "@/lib/core";
import { requireViewer } from "@/lib/session";

export const metadata: Metadata = { title: "Review schools · Forsemus", robots: { index: false } };

export default async function Admin() {
  const v = await requireViewer("/admin");
  if (!v.admin) notFound();
  const d = await db();
  const [pending, s] = await Promise.all([pendingSchools(d), stats(d)]);
  return (
    <section className="fa-page">
      <h1 className="fa-h1">Review schools</h1>
      <p className="fa-sub fa-sub-tight">{s.schools} verified schools · {s.open} open requests · {s.delivered} delivered</p>
      <div className="fa-block">
        {pending.length ? (
          <ul className="fa-list">
            {pending.map(p => (
              <li key={p.id} className="fa-row fa-review">
                <span className="fa-row-main">
                  <b>{p.name}</b>
                  <span>{[p.city, p.region, p.country].filter(Boolean).join(", ")} · signed up {day(p.created_at)}</span>
                  <span>
                    {p.verify_method === "domain" ? <>Email domain <b className="fa-mono">{p.domain}</b></> : <>School code <b className="fa-mono">{p.school_code}</b>{p.country === "IN" && <> · <a className="ng-link" href="https://udiseplus.gov.in/#/en/search" target="_blank" rel="noopener noreferrer">Look up on UDISE+</a></>}</>}
                    {p.contact && <> · {p.contact}</>}
                  </span>
                  <span className="fa-pre">{p.address}</span>
                </span>
                <span className="fa-review-acts">
                  <ActionForm action={reviewAction} hidden={{ id: p.id, decision: "verified" }}><Submit className="ng-btn fa-btn-sm" pending="…">Verify</Submit></ActionForm>
                  <ActionForm action={reviewAction} hidden={{ id: p.id, decision: "rejected" }}><Submit className="ng-btn ng-btn-soft fa-btn-sm" pending="…">Reject</Submit></ActionForm>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="Nothing to review" body="New schools that are not on a school-only domain will show up here." />
        )}
      </div>
    </section>
  );
}
