/* Every rule about accounts, schools and requests lives here, as plain functions over a Db.
   Server actions call these; the tests call the same functions against an in-memory Postgres. */
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { Db } from "./db";
import { emailDomain, isFreeMail, isSchoolDomain, km } from "./rules";

export class UserError extends Error {}

export type School = {
  id: string; name: string; country: string; postal_code: string; city: string | null; region: string | null;
  lat: number; lon: number; address: string; domain: string | null; school_code: string | null;
  verify_method: "domain" | "code"; status: "pending" | "verified" | "rejected"; created_at: Date;
};
export type User = { id: string; email: string; name: string | null; role: string | null; school_id: string | null };
export type Status = "open" | "matched" | "shipped" | "delivered" | "cancelled";
export type Req = {
  id: string; school_id: string; created_by: string; item: string; quantity: number; for_class: string; note: string | null;
  status: Status; giver_school_id: string | null; giver_user_id: string | null; tracking: string | null;
  matched_at: Date | null; shipped_at: Date | null; delivered_at: Date | null; created_at: Date;
  school_name: string; school_city: string | null; school_region: string | null; lat: number; lon: number;
  giver_name: string | null; giver_city: string | null;
};

const CODE_TTL_MIN = 10;
const CODE_MAX_ATTEMPTS = 5;
const CODES_PER_HOUR = 5;
export const SESSION_DAYS = 30;

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const codeHash = (email: string, code: string) => sha(`${process.env.SESSION_SECRET ?? "forsemus"}:${email}:${code}`);

/* ---------- Sign-in codes ---------- */

export async function issueCode(db: Db, email: string): Promise<string> {
  const [{ n }] = await db.query<{ n: number }>(
    `select count(*)::int as n from login_codes where email = $1 and created_at > now() - interval '1 hour'`, [email]);
  if (n >= CODES_PER_HOUR) throw new UserError("Too many codes sent to this address. Try again in an hour.");
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await db.query(
    `insert into login_codes (email, code_hash, expires_at) values ($1, $2, now() + make_interval(mins => $3::int))`,
    [email, codeHash(email, code), CODE_TTL_MIN]);
  return code;
}

/* Checks the newest live code. Wrong guesses count against it; five and it is spent. */
export async function redeemCode(db: Db, email: string, code: string): Promise<User> {
  const [row] = await db.query<{ id: string; code_hash: string; attempts: number }>(
    `select id, code_hash, attempts from login_codes where email = $1 and expires_at > now() order by created_at desc limit 1`, [email]);
  if (!row) throw new UserError("That code has expired. Send a new one.");
  if (row.attempts >= CODE_MAX_ATTEMPTS) throw new UserError("Too many wrong tries. Send a new code.");
  const a = Buffer.from(row.code_hash);
  const b = Buffer.from(codeHash(email, code.replace(/\D/g, "")));
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    const [{ attempts }] = await db.query<{ attempts: number }>(
      `update login_codes set attempts = attempts + 1 where id = $1 returning attempts`, [row.id]);
    const left = CODE_MAX_ATTEMPTS - attempts;
    throw new UserError(left > 0 ? `That code is not right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Send a new code.");
  }
  /* Spend every live code but keep the rows for an hour, so the send limit still counts them. */
  await db.query(`update login_codes set expires_at = now() where email = $1 and expires_at > now()`, [email]);
  await db.query(`delete from login_codes where created_at < now() - interval '1 day'`);
  const [user] = await db.query<User>(
    `insert into users (email) values ($1) on conflict (email) do update set email = excluded.email
     returning id, email, name, role, school_id`, [email]);
  return joinDomainSchool(db, user);
}

/* A colleague may have registered the school since this person last signed in. */
export async function joinDomainSchool(db: Db, user: User): Promise<User> {
  if (user.school_id) return user;
  const [school] = await db.query<{ id: string }>(
    `select id from schools where domain = $1 and status <> 'rejected'`, [emailDomain(user.email)]);
  if (!school) return user;
  const [u] = await db.query<User>(
    `update users set school_id = $2 where id = $1 returning id, email, name, role, school_id`, [user.id, school.id]);
  return u;
}

/* ---------- Sessions ---------- */

export async function createSession(db: Db, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await db.query(
    `insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3::int))`,
    [sha(token), userId, SESSION_DAYS]);
  await db.query(`delete from sessions where expires_at < now()`);
  return token;
}

export async function sessionUser(db: Db, token: string | undefined): Promise<User | null> {
  if (!token) return null;
  const [u] = await db.query<User>(
    `select u.id, u.email, u.name, u.role, u.school_id from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`, [sha(token)]);
  return u ?? null;
}

export async function endSession(db: Db, token: string) {
  await db.query(`delete from sessions where token_hash = $1`, [sha(token)]);
}

/* ---------- Schools ---------- */

export async function getSchool(db: Db, id: string | null): Promise<School | null> {
  if (!id) return null;
  const [s] = await db.query<School>(`select * from schools where id = $1`, [id]);
  return s ?? null;
}

export async function domainSchool(db: Db, email: string): Promise<School | null> {
  const [s] = await db.query<School>(`select * from schools where domain = $1`, [emailDomain(email)]);
  return s ?? null;
}

export type NewSchool = {
  name: string; country: string; postal_code: string; address: string; method: "domain" | "code"; school_code: string | null;
  place: { lat: number; lon: number; city: string | null; region: string | null };
  person: { name: string; role: string };
};

/* Email-domain schools on a school-only domain (.k12, .edu, .ac.uk...) are verified at once, because the
   person just proved they own an inbox there. Everything else waits for a person to review it. */
export async function registerSchool(db: Db, user: User, s: NewSchool): Promise<School> {
  if (user.school_id) throw new UserError("You already belong to a school.");
  const domain = emailDomain(user.email);
  let status: School["status"] = "pending";
  let schoolDomain: string | null = null;
  if (s.method === "domain") {
    if (isFreeMail(domain)) throw new UserError("A personal email cannot verify a school. Use your school email, or the school code.");
    const taken = await domainSchool(db, user.email);
    if (taken) throw new UserError(`${taken.name} already uses ${domain}. Sign out and back in to join it.`);
    schoolDomain = domain;
    if (isSchoolDomain(domain)) status = "verified";
  } else if (!s.school_code) {
    throw new UserError("Enter the school's official code.");
  }
  const [school] = await db.query<School>(
    `insert into schools (name, country, postal_code, city, region, lat, lon, address, domain, school_code, verify_method, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning *`,
    [s.name, s.country, s.postal_code, s.place.city, s.place.region, s.place.lat, s.place.lon, s.address, schoolDomain,
      s.school_code, s.method, status]);
  await db.query(`update users set school_id = $2, name = $3, role = $4 where id = $1`, [user.id, school.id, s.person.name, s.person.role]);
  return school;
}

export async function updateProfile(db: Db, userId: string, name: string, role: string) {
  await db.query(`update users set name = $2, role = $3 where id = $1`, [userId, name, role]);
}

export async function pendingSchools(db: Db) {
  return db.query<School & { contact: string | null }>(
    `select s.*, (select email from users u where u.school_id = s.id order by created_at limit 1) as contact
     from schools s where status = 'pending' order by created_at`);
}

export async function reviewSchool(db: Db, id: string, status: "verified" | "rejected") {
  const rows = await db.query(`update schools set status = $2 where id = $1 and status = 'pending' returning id`, [id, status]);
  if (!rows.length) throw new UserError("That school was already reviewed.");
}

export async function schoolEmails(db: Db, schoolId: string) {
  return (await db.query<{ email: string }>(`select email from users where school_id = $1`, [schoolId])).map(r => r.email);
}

/* ---------- Requests ---------- */

const REQ_SELECT = `
  select r.*, s.name as school_name, s.city as school_city, s.region as school_region, s.lat, s.lon,
         g.name as giver_name, g.city as giver_city
  from requests r join schools s on s.id = r.school_id left join schools g on g.id = r.giver_school_id`;

async function verifiedSchool(db: Db, user: User): Promise<School> {
  const school = await getSchool(db, user.school_id);
  if (!school) throw new UserError("Set up your school first.");
  if (school.status !== "verified") throw new UserError("Your school is still being verified.");
  return school;
}

export async function createRequest(db: Db, user: User, r: { item: string; quantity: number; for_class: string; note: string | null }) {
  const school = await verifiedSchool(db, user);
  const [row] = await db.query<{ id: string }>(
    `insert into requests (school_id, created_by, item, quantity, for_class, note) values ($1,$2,$3,$4,$5,$6) returning id`,
    [school.id, user.id, r.item, r.quantity, r.for_class, r.note]);
  return row.id;
}

export async function getRequest(db: Db, id: string): Promise<Req | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [r] = await db.query<Req>(`${REQ_SELECT} where r.id = $1`, [id]);
  return r ?? null;
}

export async function schoolRequests(db: Db, schoolId: string) {
  return db.query<Req>(`${REQ_SELECT} where r.school_id = $1 order by r.created_at desc`, [schoolId]);
}

export async function schoolGiving(db: Db, schoolId: string) {
  return db.query<Req>(`${REQ_SELECT} where r.giver_school_id = $1 order by coalesce(r.matched_at, r.created_at) desc`, [schoolId]);
}

/* Open requests from verified schools, nearest first when we know where the viewer is. */
export async function openRequests(db: Db, opts: { near?: { lat: number; lon: number }; radiusKm?: number; excludeSchool?: string; limit?: number }) {
  const rows = await db.query<Req>(
    `${REQ_SELECT} where r.status = 'open' and s.status = 'verified' ${opts.excludeSchool ? "and r.school_id <> $1" : ""}
     order by r.created_at desc limit 500`, opts.excludeSchool ? [opts.excludeSchool] : []);
  const withDist = rows.map(r => ({ ...r, km: opts.near ? km(opts.near, r) : null }));
  const within = opts.near && opts.radiusKm ? withDist.filter(r => r.km! <= opts.radiusKm!) : withDist;
  if (opts.near) within.sort((a, b) => a.km! - b.km!);
  return within.slice(0, opts.limit ?? 100);
}

/* Each transition is one conditional UPDATE, so two schools racing for the same request,
   or a cancel racing an offer, can never both win. */
async function transition(db: Db, sql: string, params: unknown[], fail: string) {
  const rows = await db.query<{ id: string }>(sql, params);
  if (!rows.length) throw new UserError(fail);
}

export async function offer(db: Db, user: User, id: string) {
  const school = await verifiedSchool(db, user);
  const r = await getRequest(db, id);
  if (!r) throw new UserError("That request no longer exists.");
  if (r.school_id === school.id) throw new UserError("This is your own school's request.");
  await transition(db,
    `update requests set status = 'matched', giver_school_id = $2, giver_user_id = $3, matched_at = now()
     where id = $1 and status = 'open' and school_id <> $2 returning id`,
    [id, school.id, user.id], "Another school already said yes to this one, or it was closed.");
}

export async function withdraw(db: Db, user: User, id: string) {
  await transition(db,
    `update requests set status = 'open', giver_school_id = null, giver_user_id = null, matched_at = null
     where id = $1 and status = 'matched' and giver_school_id = $2 returning id`,
    [id, user.school_id], "This can only be undone before it ships.");
}

export async function markShipped(db: Db, user: User, id: string, tracking: string | null) {
  await transition(db,
    `update requests set status = 'shipped', tracking = $3, shipped_at = now()
     where id = $1 and status = 'matched' and giver_school_id = $2 returning id`,
    [id, user.school_id, tracking], "Only the school sending this can mark it shipped, and only once.");
}

/* Received works from matched too: a school next door may simply walk the box over. */
export async function markDelivered(db: Db, user: User, id: string) {
  await transition(db,
    `update requests set status = 'delivered', delivered_at = now()
     where id = $1 and status in ('matched', 'shipped') and school_id = $2 returning id`,
    [id, user.school_id], "Only the school that asked can confirm delivery, after a school says yes.");
}

export async function cancelRequest(db: Db, user: User, id: string) {
  await transition(db,
    `update requests set status = 'cancelled' where id = $1 and status in ('open', 'matched') and school_id = $2 returning id`,
    [id, user.school_id], "A request can be closed only before it ships.");
}

export async function stats(db: Db) {
  const [s] = await db.query<{ schools: number; delivered: number; open: number }>(
    `select (select count(*)::int from schools where status = 'verified') as schools,
            (select count(*)::int from requests where status = 'delivered') as delivered,
            (select count(*)::int from requests where status = 'open') as open`);
  return s;
}
