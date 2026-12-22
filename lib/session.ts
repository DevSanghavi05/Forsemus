/* Request-scoped helpers: who is signed in, and guards for pages. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, dbConfigured } from "./db";
import { getSchool, sessionUser, type School, type User } from "./core";

export const COOKIE = "fsm_session";

export const isAdmin = (email: string) =>
  (process.env.ADMIN_EMAILS ?? "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean).includes(email);

export type Viewer = { user: User; school: School | null; admin: boolean };

export const viewer = cache(async (): Promise<Viewer | null> => {
  /* Read the cookie first: it marks every page that asks "who is this?" as per-request, even with no database yet. */
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !dbConfigured()) return null;
  const d = await db();
  const user = await sessionUser(d, token);
  if (!user) return null;
  return { user, school: await getSchool(d, user.school_id), admin: isAdmin(user.email) };
});

/* Only same-site paths, so a crafted ?next= cannot bounce someone to another site. */
export const safeNext = (next: unknown) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : null;

export async function requireViewer(next: string): Promise<Viewer> {
  const v = await viewer();
  if (!v) redirect(`/signin?next=${encodeURIComponent(next)}`);
  return v;
}

export async function requireSchool(next: string): Promise<Viewer & { school: School }> {
  const v = await requireViewer(next);
  if (!v.school) redirect(`/welcome?next=${encodeURIComponent(next)}`);
  return v as Viewer & { school: School };
}
