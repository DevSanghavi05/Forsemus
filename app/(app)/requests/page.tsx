import type { Metadata } from "next";
import Link from "next/link";
import { Empty, RequestRow } from "@/app/components/app/bits";
import { db, dbConfigured } from "@/lib/db";
import { openRequests } from "@/lib/core";
import { viewer } from "@/lib/session";

export const metadata: Metadata = { title: "Requests · Forsemus" };

const RADII = [["25", "25 km"], ["80", "80 km"], ["250", "250 km"], ["all", "Anywhere"]] as const;

export default async function Requests({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  if (!dbConfigured()) return null;
  const v = await viewer();
  const want = (await searchParams).r;
  const r = RADII.find(([k]) => k === want)?.[0] ?? "80";
  const here = v?.school ?? null;
  const rows = await openRequests(await db(), {
    near: here ? { lat: here.lat, lon: here.lon } : undefined,
    radiusKm: here && r !== "all" ? Number(r) : undefined,
    excludeSchool: here?.id,
  });

  return (
    <section className="fa-page">
      <div className="fa-title-row">
        <div>
          <h1 className="fa-h1">{here ? `Near ${here.city ?? here.name}` : "Open requests"}</h1>
          <p className="fa-sub fa-sub-tight">
            {here ? "Classrooms nearby that need supplies. Nearest first." : "What classrooms are asking for right now, newest first."}
          </p>
        </div>
        {here && (
          <nav className="fa-seg" aria-label="Distance">
            {RADII.map(([k, label]) => (
              <Link key={k} href={`/requests?r=${k}`} aria-current={k === r ? "true" : undefined}>{label}</Link>
            ))}
          </nav>
        )}
      </div>

      {!v && (
        <div className="fa-callout">
          <b>Have something a class needs?</b>
          <p><Link className="ng-link" href="/signin?next=/requests">Sign in with your school email</Link> to see distances and say yes.</p>
        </div>
      )}

      {rows.length ? (
        <ul className="fa-list">{rows.map(x => <RequestRow key={x.id} r={x} />)}</ul>
      ) : (
        <Empty
          title={here && r !== "all" ? `No open requests within ${r} km` : "No open requests right now"}
          body={here && r !== "all" ? "Try a wider distance, or post what your own classes need." : "When a verified school posts a need, it shows up here."}
          action={here && r !== "all" ? <Link className="ng-link" href="/requests?r=all">Look anywhere</Link> : <Link className="ng-link" href="/post">Post a need</Link>}
        />
      )}
    </section>
  );
}
