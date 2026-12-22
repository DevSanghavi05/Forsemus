import Link from "next/link";
import type { Req } from "@/lib/core";
import { STATUS_LABEL } from "@/lib/rules";

export const Chip = ({ status }: { status: string }) => <span className={`fa-chip fa-chip-${status}`}>{STATUS_LABEL[status] ?? status}</span>;

export const day = (d: Date | string | null) =>
  d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";

export const place = (r: { school_city: string | null; school_region: string | null }) => [r.school_city, r.school_region].filter(Boolean).join(", ");

export const distance = (k: number | null | undefined) => (k == null ? null : k < 1 ? "Under 1 km" : `${Math.round(k)} km away`);

export function RequestRow({ r, show = "school" }: { r: Req & { km?: number | null }; show?: "school" | "giver" | "none" }) {
  const meta = show === "school"
    ? [r.school_name, distance(r.km) ?? place(r)]
    : show === "giver" && r.giver_name ? [`From ${r.giver_name}`, day(r.created_at)] : [day(r.created_at)];
  return (
    <li className="fa-row">
      <Link href={`/requests/${r.id}`} className="fa-row-link">
        <span className="fa-row-main">
          <b><span className="fa-qty">{r.quantity}</span> {r.item}</b>
          <span>{r.for_class} · {meta.filter(Boolean).join(" · ")}</span>
        </span>
        <Chip status={r.status} />
        <svg viewBox="0 0 16 16" aria-hidden="true" className="fa-row-go"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </Link>
    </li>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="fa-empty">
      <b>{title}</b>
      <p>{body}</p>
      {action}
    </div>
  );
}
