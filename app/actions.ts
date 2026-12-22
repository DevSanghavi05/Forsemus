"use server";

/* Every mutation in the app. Each one re-checks who is signed in; nothing trusts the form. */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { db } from "@/lib/db";
import * as core from "@/lib/core";
import { emailConfigured, sendEmail, siteUrl } from "@/lib/email";
import { lookupPostal, COUNTRIES } from "@/lib/geo";
import { cleanSchoolCode, EMAIL_RE, fedexTrackUrl, normalizeEmail } from "@/lib/rules";
import { COOKIE, isAdmin, safeNext, viewer } from "@/lib/session";

export type FormState = { error?: string; ok?: string; step?: "code"; email?: string; devCode?: string } | null;

const str = (fd: FormData, k: string, max = 200) => String(fd.get(k) ?? "").trim().slice(0, max);

async function guard<T>(fn: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof core.UserError) return { error: e.message };
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_")) throw e;
    console.error(e);
    return { error: "Something went wrong on our side. Please try again." };
  }
}

async function signedIn() {
  const v = await viewer();
  if (!v) throw new core.UserError("Your session ended. Sign in again.");
  return v;
}

/* ---------- Sign in ---------- */

export async function sendCode(_: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(str(fd, "email", 254));
  if (!EMAIL_RE.test(email)) return { error: "Enter a full email address, like name@yourschool.org." };
  if (!emailConfigured() && process.env.NODE_ENV === "production") {
    return { error: "Sign-in email is not switched on yet. Please check back soon." };
  }
  return guard(async () => {
    const code = await core.issueCode(await db(), email);
    const sent = await sendEmail(email, `${code} is your Forsemus code`,
      `Your Forsemus sign-in code is ${code}.\n\nIt works for 10 minutes. If you did not ask for it, you can ignore this email.`);
    if (!sent) throw new core.UserError("We could not send the email. Check the address and try again.");
    return { step: "code" as const, email, devCode: emailConfigured() ? undefined : code };
  });
}

export async function verifyCode(_: FormState, fd: FormData): Promise<FormState> {
  const email = normalizeEmail(str(fd, "email", 254));
  const code = str(fd, "code", 12);
  const res = await guard(async () => {
    const d = await db();
    const user = await core.redeemCode(d, email, code);
    const token = await core.createSession(d, user.id);
    (await cookies()).set(COOKIE, token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: core.SESSION_DAYS * 86400,
    });
    return user;
  });
  if ("error" in res) return { step: "code", email, error: res.error };
  revalidatePath("/", "layout");
  const next = safeNext(fd.get("next"));
  redirect(res.school_id ? (next ?? "/dashboard") : `/welcome${next ? `?next=${encodeURIComponent(next)}` : ""}`);
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await core.endSession(await db(), token);
  jar.delete(COOKIE);
  revalidatePath("/", "layout");
  redirect("/");
}

/* ---------- School setup ---------- */

export async function setupSchool(_: FormState, fd: FormData): Promise<FormState> {
  const v = await viewer();
  if (!v) redirect("/signin?next=/welcome");
  if (v.user.school_id) redirect("/dashboard");
  const name = str(fd, "name", 120);
  const country = str(fd, "country", 2);
  const postal = str(fd, "postal", 16);
  const address = str(fd, "address", 400);
  const method = fd.get("method") === "code" ? "code" : "domain";
  const person = { name: str(fd, "person", 80), role: str(fd, "role", 60) };
  if (!person.name) return { error: "Add your name, so other schools know who they are helping." };
  if (!person.role) return { error: "Add your role, like Teacher or Principal." };
  if (name.length < 3) return { error: "Enter the school's full name." };
  if (!COUNTRIES.some(([c]) => c === country)) return { error: "Choose the school's country." };
  if (!postal) return { error: "Enter the school's postal code." };
  if (address.length < 10) return { error: "Enter the full shipping address, so a giving school can send the box." };
  let schoolCode: string | null = null;
  if (method === "code") {
    schoolCode = cleanSchoolCode(country, str(fd, "code", 40));
    if (!schoolCode) return { error: country === "IN" ? "A UDISE code has 11 digits." : "Enter the school's official code, letters and numbers only." };
  }
  const place = await lookupPostal(country, postal);
  if (!place) return { error: "We could not find that postal code. Check it and the country." };
  const res = await guard(async () => core.registerSchool(await db(), v.user, {
    name, country, postal_code: postal.toUpperCase(), address, method, school_code: schoolCode, place, person,
  }));
  if ("error" in res) return res;
  if (res.status === "pending") notifyAdmins(res.name, v.user.email);
  revalidatePath("/", "layout");
  redirect(safeNext(fd.get("next")) ?? "/dashboard");
}

function notifyAdmins(school: string, contact: string) {
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map(s => s.trim()).filter(Boolean);
  after(() => Promise.all(admins.map(to => sendEmail(to, `New school to review: ${school}`, `${school} (${contact}) is waiting for review.\n\n${siteUrl()}/admin`))));
}

export async function saveProfile(_: FormState, fd: FormData): Promise<FormState> {
  return guard(async () => {
    const v = await signedIn();
    const name = str(fd, "person", 80), role = str(fd, "role", 60);
    if (!name || !role) throw new core.UserError("Add both your name and your role.");
    await core.updateProfile(await db(), v.user.id, name, role);
    revalidatePath("/dashboard");
    return { ok: "Saved." };
  });
}

/* ---------- Requests ---------- */

export async function postRequest(_: FormState, fd: FormData): Promise<FormState> {
  const item = str(fd, "item", 120);
  const quantity = Number(str(fd, "quantity", 6));
  const forClass = str(fd, "for", 80);
  const note = str(fd, "note", 600) || null;
  if (item.length < 2) return { error: "Say what the class needs." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10000) return { error: "Quantity should be a whole number from 1 to 10,000." };
  if (!forClass) return { error: "Say which class or room this is for." };
  const res = await guard(async () => core.createRequest(await db(), await signedIn().then(v => v.user), { item, quantity, for_class: forClass, note }));
  if (typeof res !== "string") return res;
  revalidatePath("/requests");
  redirect(`/requests/${res}?posted=1`);
}

async function requestAction(fd: FormData, run: (d: Awaited<ReturnType<typeof db>>, v: Awaited<ReturnType<typeof signedIn>>, id: string) => Promise<void>): Promise<FormState> {
  const id = str(fd, "id", 40);
  const res = await guard(async () => {
    const d = await db();
    await run(d, await signedIn(), id);
    return { ok: "Done." };
  });
  revalidatePath(`/requests/${id}`);
  revalidatePath("/requests");
  revalidatePath("/dashboard");
  return res;
}

async function tell(d: Awaited<ReturnType<typeof db>>, schoolId: string | null, subject: string, body: string) {
  if (!schoolId) return;
  await Promise.all((await core.schoolEmails(d, schoolId)).map(to => sendEmail(to, subject, body)));
}

export async function offerAction(_: FormState, fd: FormData) {
  return requestAction(fd, async (d, v, id) => {
    await core.offer(d, v.user, id);
    const r = (await core.getRequest(d, id))!;
    await tell(d, r.school_id, `${v.school!.name} has your ${r.item}`,
      `${v.school!.name} said yes to "${r.quantity} × ${r.item}" for ${r.for_class}. They will ship it with FedEx.\n\n${siteUrl()}/requests/${id}`);
  });
}

export async function withdrawAction(_: FormState, fd: FormData) {
  return requestAction(fd, async (d, v, id) => {
    const before = await core.getRequest(d, id);
    await core.withdraw(d, v.user, id);
    if (before) await tell(d, before.school_id, `${v.school!.name} can no longer send ${before.item}`,
      `Your request is open again, so other schools nearby can say yes.\n\n${siteUrl()}/requests/${id}`);
  });
}

export async function shipAction(_: FormState, fd: FormData) {
  const tracking = str(fd, "tracking", 40).replace(/\s+/g, "") || null;
  if (tracking && !/^[A-Za-z0-9]{8,34}$/.test(tracking)) return { error: "A FedEx tracking number is 12 to 22 digits. Leave it blank if you delivered by hand." };
  return requestAction(fd, async (d, v, id) => {
    await core.markShipped(d, v.user, id, tracking);
    const r = (await core.getRequest(d, id))!;
    await tell(d, r.school_id, `Your ${r.item} are on the way`,
      `${v.school!.name} shipped "${r.quantity} × ${r.item}".${tracking ? `\nTrack it: ${fedexTrackUrl(tracking)}` : ""}\n\nWhen the box arrives, mark it received: ${siteUrl()}/requests/${id}`);
  });
}

export async function deliveredAction(_: FormState, fd: FormData) {
  return requestAction(fd, async (d, v, id) => {
    await core.markDelivered(d, v.user, id);
    const r = (await core.getRequest(d, id))!;
    await tell(d, r.giver_school_id, `${r.school_name} received the ${r.item}`,
      `${r.school_name} confirmed that "${r.quantity} × ${r.item}" arrived for ${r.for_class}. Thank you.\n\n${siteUrl()}/requests/${id}`);
  });
}

export async function cancelAction(_: FormState, fd: FormData) {
  return requestAction(fd, async (d, v, id) => {
    const before = await core.getRequest(d, id);
    await core.cancelRequest(d, v.user, id);
    if (before?.giver_school_id) await tell(d, before.giver_school_id, `${before.school_name} no longer needs ${before.item}`,
      `They closed the request, so there is nothing to ship.\n\n${siteUrl()}/requests/${id}`);
  });
}

/* ---------- Review ---------- */

export async function reviewAction(_: FormState, fd: FormData): Promise<FormState> {
  const res = await guard(async () => {
    const v = await signedIn();
    if (!isAdmin(v.user.email)) throw new core.UserError("Only reviewers can do this.");
    const d = await db();
    const id = str(fd, "id", 40);
    const decision = fd.get("decision") === "verified" ? "verified" : "rejected";
    await core.reviewSchool(d, id, decision);
    const s = await core.getSchool(d, id);
    if (s) await tell(d, s.id, decision === "verified" ? `${s.name} is verified on Forsemus` : `We could not verify ${s.name}`,
      decision === "verified"
        ? `Your school can now post requests and say yes to schools nearby.\n\n${siteUrl()}/dashboard`
        : `We could not confirm that ${s.name} is a school. Reply to this email if you think this is a mistake.`);
    return { ok: decision === "verified" ? "Verified." : "Rejected." };
  });
  revalidatePath("/admin");
  return res;
}
