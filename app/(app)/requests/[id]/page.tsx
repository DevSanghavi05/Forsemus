import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, CopyButton, Submit } from "@/app/components/app/forms";
import { Chip, day, distance, place } from "@/app/components/app/bits";
import { cancelAction, deliveredAction, offerAction, shipAction, withdrawAction } from "@/app/actions";
import { db, dbConfigured } from "@/lib/db";
import { getRequest, getSchool } from "@/lib/core";
import { fedexShipUrl, fedexTrackUrl, km } from "@/lib/rules";
import { viewer } from "@/lib/session";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  if (!dbConfigured()) return { title: "Request · Forsemus" };
  const r = await getRequest(await db(), (await params).id);
  return { title: r ? `${r.quantity} ${r.item} · Forsemus` : "Request · Forsemus" };
}

export default async function RequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ posted?: string }> }) {
  if (!dbConfigured()) return null;
  const { id } = await params;
  const d = await db();
  const r = await getRequest(d, id);
  if (!r) notFound();
  const v = await viewer();
  const mine = !!v?.school && v.school.id === r.school_id;
  const giving = !!v?.school && v.school.id === r.giver_school_id;
  const canOffer = !!v?.school && v.school.status === "verified" && !mine && r.status === "open";
  const asker = mine || giving ? await getSchool(d, r.school_id) : null;
  const away = v?.school && !mine ? distance(km(v.school, r)) : null;
  const posted = (await searchParams).posted === "1" && mine;
  const hidden = { id: r.id };

  const steps: [string, Date | null, boolean][] = [
    ["Posted", r.created_at, true],
    [r.giver_name ? `${r.giver_name} said yes` : "A school says yes", r.matched_at, !!r.matched_at],
    ["Shipped", r.shipped_at, !!r.shipped_at],
    ["Delivered", r.delivered_at, !!r.delivered_at],
  ];

  return (
    <section className="fa-page fa-narrow">
      <Link href={mine ? "/dashboard" : "/requests"} className="fa-back">
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
        {mine ? "Your school" : "All requests"}
      </Link>

      {posted && <p className="fa-msg fa-msg-ok" role="status">Posted. Schools nearby can see it now, and we will email you when one says yes.</p>}

      <div className="fa-req-head">
        <Chip status={r.status} />
        <h1 className="fa-h1"><span className="fa-qty">{r.quantity}</span> {r.item}</h1>
        <p className="fa-sub fa-sub-tight">For {r.for_class} at {r.school_name}{place(r) ? `, ${place(r)}` : ""}{away ? ` · ${away}` : ""}</p>
      </div>

      {r.note && <p className="fa-note">{r.note}</p>}

      {r.status !== "cancelled" ? (
        <ol className="fa-timeline">
          {steps.map(([label, at, done], n) => (
            <li key={n} data-done={done}>
              <span className="fa-dot" aria-hidden="true">{done ? <svg viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" /></svg> : n + 1}</span>
              <b>{label}</b>
              {at && <span>{day(at)}</span>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="fa-callout">This request was closed by {r.school_name}.</p>
      )}

      {/* Someone else's open request: say yes. */}
      {canOffer && (
        <div className="fa-panel fa-act">
          <h2 className="fa-h2">Does {v!.school!.name} have this?</h2>
          <p>Say yes and the address appears here. You ship it with FedEx and pay FedEx directly. {r.school_name} gets an email right away.</p>
          <ActionForm action={offerAction} hidden={hidden} className="fa-form">
            <Submit pending="Saying yes…">Yes, we have this</Submit>
          </ActionForm>
        </div>
      )}
      {r.status === "open" && !v && (
        <div className="fa-panel fa-act">
          <h2 className="fa-h2">Have this to spare?</h2>
          <p>Sign in with your school email to say yes.</p>
          <Link className="ng-btn" href={`/signin?next=/requests/${r.id}`}>Sign in</Link>
        </div>
      )}
      {r.status === "open" && v && !v.school && (
        <div className="fa-panel fa-act"><p>Set up your school to say yes. <Link className="ng-link" href={`/welcome?next=/requests/${r.id}`}>Set up</Link></p></div>
      )}
      {r.status === "open" && v?.school && v.school.status !== "verified" && !mine && (
        <div className="fa-callout"><p>You can say yes once your school is verified.</p></div>
      )}

      {/* The giving school: everything it needs to ship. */}
      {giving && asker && r.status === "matched" && (
        <div className="fa-panel fa-act">
          <h2 className="fa-h2">Ship it</h2>
          <div className="fa-label">
            <div><span>Ship to</span><b className="fa-pre">{asker.address}</b></div>
            <div><span>Attention</span><b>{r.for_class}</b></div>
            <div><span>Contents</span><b>{r.quantity} × {r.item}</b></div>
          </div>
          <div className="fa-actions">
            <CopyButton text={`${asker.address}\nAttn: ${r.for_class}`} label="Copy address" />
            <a className="ng-btn" href={fedexShipUrl(asker.country)} target="_blank" rel="noopener noreferrer">Open FedEx shipping</a>
          </div>
          <ActionForm action={shipAction} hidden={hidden} className="fa-form fa-inline">
            <label className="fa-field">
              <span>FedEx tracking number <em>Optional</em></span>
              <input name="tracking" inputMode="numeric" maxLength={40} placeholder="1234 5678 9012" />
            </label>
            <Submit className="ng-btn" pending="Saving…">Mark shipped</Submit>
          </ActionForm>
          <ActionForm action={withdrawAction} hidden={hidden} className="fa-form">
            <Submit className="ng-link fa-linkbtn" pending="Undoing…">We can no longer send this</Submit>
          </ActionForm>
        </div>
      )}

      {/* Tracking, for both schools once shipped. */}
      {(mine || giving) && r.status !== "open" && r.tracking && (
        <p className="fa-track">
          FedEx tracking <b className="fa-mono">{r.tracking}</b>{" "}
          <a className="ng-link" href={fedexTrackUrl(r.tracking)} target="_blank" rel="noopener noreferrer">Track the box</a>
        </p>
      )}

      {/* The school that asked: confirm delivery or close. */}
      {mine && (r.status === "matched" || r.status === "shipped") && (
        <div className="fa-panel fa-act">
          <h2 className="fa-h2">{r.status === "shipped" ? "On its way" : `${r.giver_name} is getting it ready`}</h2>
          <p>When the box arrives, mark it received so {r.giver_name} knows it got here.</p>
          <ActionForm action={deliveredAction} hidden={hidden} className="fa-form">
            <Submit pending="Saving…">We received it</Submit>
          </ActionForm>
        </div>
      )}
      {mine && (r.status === "open" || r.status === "matched") && (
        <ActionForm action={cancelAction} hidden={hidden} className="fa-form fa-close">
          <Submit className="ng-link fa-linkbtn" pending="Closing…">We no longer need this</Submit>
        </ActionForm>
      )}
      {r.status === "delivered" && (mine || giving) && (
        <p className="fa-callout fa-callout-ok">Delivered {day(r.delivered_at)}. {mine ? `Thank ${r.giver_name}!` : `Thank you for helping ${r.school_name}.`}</p>
      )}
    </section>
  );
}
