/* Behavioural tests for lib/core.ts against a real (in-memory) Postgres. Run with `npm test`. */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { connectPostgres, wrapPglite, type Db } from "../lib/db";
import * as core from "../lib/core";
import { SCHEMA } from "../lib/schema";
import { cleanSchoolCode, isSchoolDomain, isFreeMail } from "../lib/rules";

let db: Db;
let shared: Db | null = null;
const SF = { lat: 37.7509, lon: -122.4153, city: "San Francisco", region: "California" };
const OAK = { lat: 37.8044, lon: -122.2712, city: "Oakland", region: "California" };
const NYC = { lat: 40.7128, lon: -74.006, city: "New York", region: "New York" };

/* TEST_DATABASE_URL runs the same suite through the production driver against a real server. */
beforeEach(async () => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) { db = await wrapPglite(new PGlite()); return; }
  shared ??= await connectPostgres(url, 1);
  db = shared;
  await db.query("drop table if exists requests, sessions, login_codes, users, schools cascade");
  for (const stmt of SCHEMA) await db.query(stmt);
});

async function signIn(email: string) {
  const code = await core.issueCode(db, email);
  return core.redeemCode(db, email, code);
}

async function school(email: string, name: string, place = SF) {
  const user = await signIn(email);
  const s = await core.registerSchool(db, user, {
    name, country: "US", postal_code: "94110", address: "1 School St", method: "domain", school_code: null, place,
    person: { name: "Ms. Teacher", role: "Teacher" },
  });
  return { user: { ...user, school_id: s.id }, school: s };
}

const rejects = (p: Promise<unknown>, re: RegExp) => assert.rejects(p, (e: Error) => e instanceof core.UserError && re.test(e.message));

test("domain rules", () => {
  assert.ok(isSchoolDomain("lincoln.k12.ca.us"));
  assert.ok(isSchoolDomain("dps.edu.in"));
  assert.ok(isSchoolDomain("stmarys.sch.uk"));
  assert.ok(!isSchoolDomain("acme.com"));
  assert.ok(isFreeMail("gmail.com"));
  assert.equal(cleanSchoolCode("IN", "0710 0100 101"), "07100100101");
  assert.equal(cleanSchoolCode("IN", "12345"), null);
});

test("sign-in codes: wrong guesses are counted and the code locks after five", async () => {
  const code = await core.issueCode(db, "a@lincoln.k12.ca.us");
  const wrong = code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 4; i++) await rejects(core.redeemCode(db, "a@lincoln.k12.ca.us", wrong), /not right/);
  await rejects(core.redeemCode(db, "a@lincoln.k12.ca.us", wrong), /Too many/);
  await rejects(core.redeemCode(db, "a@lincoln.k12.ca.us", code), /Too many/);
});

test("sign-in codes: a code works once, and sending is rate limited", async () => {
  const code = await core.issueCode(db, "b@lincoln.k12.ca.us");
  const u = await core.redeemCode(db, "b@lincoln.k12.ca.us", code);
  assert.equal(u.email, "b@lincoln.k12.ca.us");
  await rejects(core.redeemCode(db, "b@lincoln.k12.ca.us", code), /expired/);
  for (let i = 0; i < 4; i++) await core.issueCode(db, "b@lincoln.k12.ca.us");
  await rejects(core.issueCode(db, "b@lincoln.k12.ca.us"), /Too many codes/);
});

test("sessions resolve to their user and end on sign out", async () => {
  const u = await signIn("c@lincoln.k12.ca.us");
  const token = await core.createSession(db, u.id);
  assert.equal((await core.sessionUser(db, token))?.id, u.id);
  assert.equal(await core.sessionUser(db, "forged"), null);
  await core.endSession(db, token);
  assert.equal(await core.sessionUser(db, token), null);
});

test("school-only domains verify at once; other domains wait for review; personal email cannot", async () => {
  const { school: k12 } = await school("t@lincoln.k12.ca.us", "Lincoln Elementary");
  assert.equal(k12.status, "verified");
  const { school: org } = await school("t@hillcrest-academy.org", "Hillcrest Academy");
  assert.equal(org.status, "pending");
  const g = await signIn("someone@gmail.com");
  await rejects(core.registerSchool(db, g, {
    name: "X", country: "US", postal_code: "94110", address: "a", method: "domain", school_code: null, place: SF, person: { name: "a", role: "b" },
  }), /personal email/);
  const coded = await core.registerSchool(db, g, {
    name: "Govt School", country: "IN", postal_code: "110001", address: "a", method: "code", school_code: "07100100101", place: SF, person: { name: "a", role: "b" },
  });
  assert.equal(coded.status, "pending");
  assert.equal((await core.pendingSchools(db)).length, 2);
  await core.reviewSchool(db, org.id, "verified");
  await rejects(core.reviewSchool(db, org.id, "rejected"), /already reviewed/);
});

test("colleague signs in AFTER the school exists: joins it automatically", async () => {
  const { school: s } = await school("first@lincoln.k12.ca.us", "Lincoln Elementary");
  const second = await signIn("second@lincoln.k12.ca.us");
  assert.equal(second.school_id, s.id);
});

test("colleague signed in BEFORE the school existed: joins on the next sign in", async () => {
  const early = await signIn("early@lincoln.k12.ca.us");
  assert.equal(early.school_id, null);
  const { school: s } = await school("first@lincoln.k12.ca.us", "Lincoln Elementary");
  const again = await signIn("early@lincoln.k12.ca.us");
  assert.equal(again.school_id, s.id);
  await rejects(core.registerSchool(db, again, {
    name: "Dup", country: "US", postal_code: "94110", address: "a", method: "domain", school_code: null, place: SF, person: { name: "a", role: "b" },
  }), /already belong/);
});

test("an unverified school can neither post nor offer", async () => {
  const { user } = await school("t@hillcrest-academy.org", "Hillcrest Academy");
  await rejects(core.createRequest(db, user, { item: "Pens", quantity: 10, for_class: "Room 1", note: null }), /being verified/);
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const id = await core.createRequest(db, asker, { item: "Pens", quantity: 10, for_class: "Room 1", note: null });
  await rejects(core.offer(db, user, id), /being verified/);
});

test("happy path: open, matched, shipped, delivered", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: giver } = await school("t@westfield.k12.ca.us", "Westfield", OAK);
  const id = await core.createRequest(db, asker, { item: "Calculators", quantity: 30, for_class: "Room 12", note: null });
  const near = await core.openRequests(db, { near: OAK, radiusKm: 80, excludeSchool: giver.school_id! });
  assert.equal(near.length, 1);
  assert.ok(near[0].km! > 10 && near[0].km! < 20);
  await core.offer(db, giver, id);
  await core.markShipped(db, giver, id, "123456789012");
  await core.markDelivered(db, asker, id);
  const r = (await core.getRequest(db, id))!;
  assert.equal(r.status, "delivered");
  assert.equal(r.giver_name, "Westfield");
  assert.equal(r.tracking, "123456789012");
});

test("radius filter hides far schools and your own school's requests", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: far } = await school("t@nyc.k12.ny.us", "NYC School", NYC);
  await core.createRequest(db, asker, { item: "Pens", quantity: 5, for_class: "Room 1", note: null });
  assert.equal((await core.openRequests(db, { near: NYC, radiusKm: 80, excludeSchool: far.school_id! })).length, 0);
  assert.equal((await core.openRequests(db, { excludeSchool: asker.school_id! })).length, 0);
  assert.equal((await core.openRequests(db, {})).length, 1);
});

test("two schools say yes at the same time: exactly one wins", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: g1 } = await school("t@westfield.k12.ca.us", "Westfield", OAK);
  const { user: g2 } = await school("t@eastside.k12.ca.us", "Eastside", OAK);
  const id = await core.createRequest(db, asker, { item: "Books", quantity: 40, for_class: "Grade 8", note: null });
  const results = await Promise.allSettled([core.offer(db, g1, id), core.offer(db, g2, id)]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal(results.filter(r => r.status === "rejected").length, 1);
});

test("cancel then offer: offer fails. offer then cancel: cancel wins and frees the giver", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: giver } = await school("t@westfield.k12.ca.us", "Westfield", OAK);
  const a = await core.createRequest(db, asker, { item: "A", quantity: 1, for_class: "R", note: null });
  await core.cancelRequest(db, asker, a);
  await rejects(core.offer(db, giver, a), /already said yes|closed/);
  const b = await core.createRequest(db, asker, { item: "B", quantity: 1, for_class: "R", note: null });
  await core.offer(db, giver, b);
  await core.cancelRequest(db, asker, b);
  await rejects(core.markShipped(db, giver, b, null), /Only the school sending/);
});

test("cannot cancel once shipped; receive before ship is allowed (walked over)", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: giver } = await school("t@westfield.k12.ca.us", "Westfield", OAK);
  const a = await core.createRequest(db, asker, { item: "A", quantity: 1, for_class: "R", note: null });
  await core.offer(db, giver, a);
  await core.markShipped(db, giver, a, null);
  await rejects(core.cancelRequest(db, asker, a), /before it ships/);
  const b = await core.createRequest(db, asker, { item: "B", quantity: 1, for_class: "R", note: null });
  await rejects(core.markDelivered(db, asker, b), /after a school says yes/);
  await core.offer(db, giver, b);
  await core.markDelivered(db, asker, b);
  await rejects(core.markShipped(db, giver, b, null), /only once/);
});

test("withdraw reopens the request for another school; outsiders cannot act", async () => {
  const { user: asker } = await school("t@lincoln.k12.ca.us", "Lincoln");
  const { user: g1 } = await school("t@westfield.k12.ca.us", "Westfield", OAK);
  const { user: g2 } = await school("t@eastside.k12.ca.us", "Eastside", OAK);
  const id = await core.createRequest(db, asker, { item: "A", quantity: 1, for_class: "R", note: null });
  await rejects(core.offer(db, asker, id), /own school/);
  await core.offer(db, g1, id);
  await rejects(core.withdraw(db, g2, id), /before it ships/);
  await rejects(core.markDelivered(db, g2, id), /Only the school that asked/);
  await rejects(core.cancelRequest(db, g2, id), /before it ships/);
  await core.withdraw(db, g1, id);
  await core.offer(db, g2, id);
  assert.equal((await core.getRequest(db, id))!.giver_name, "Eastside");
});
