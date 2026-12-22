import { HeroParticles } from "../components/HeroParticles";
import { StickySteps, type StepItem } from "../components/StickySteps";
import { TabbedFrame, type FrameItem } from "../components/TabbedFrame";
import type { Metadata } from "next";
import { Faq } from "../components/Faq";

export const metadata: Metadata = { title: "Forsemus, previous design", robots: { index: false } };

const Mark = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="mark">
    <path d="M12 2.5 21 7.5 12 12.5 3 7.5z" fill="var(--lime)" />
    <path d="M3 7.5 12 12.5v9L3 16.5z" fill="var(--ink)" />
    <path d="M21 7.5 12 12.5v9l9-5z" fill="#8a8a90" />
  </svg>
);

const Row = ({ k, v, tone, i = 0 }: { k: string; v: string; tone?: string; i?: number }) => (
  <div className="row" style={{ "--i": i } as React.CSSProperties}><span>{k}</span><b className={tone}>{v}</b></div>
);

/* A value that flips from its "before" to its "after" state when its step becomes active. */
const Flip = ({ k, from, to, i = 0 }: { k: string; from: string; to: string; i?: number }) => (
  <div className="row" style={{ "--i": i } as React.CSSProperties}>
    <span>{k}</span>
    <b className="flip"><span className="flip-from">{from}</span><span className="flip-to">{to}</span></b>
  </div>
);

const STEPS: StepItem[] = [
  {
    title: "Post what your class needs",
    body: "A teacher, parent or administrator asks for a class or the whole school. Requests go to a classroom, never to one person.",
    ui: (
      <div className="card">
        <Row k="Item" v="Graphing calculators" i={0} />
        <Row k="Quantity" v="30" i={1} />
        <Row k="For" v="Room 12, Grade 8 math" i={2} />
        <Flip k="Status" from="Draft" to="Posted" i={3} />
      </div>
    ),
  },
  {
    title: "Schools check their shelves",
    body: "Schools with extra see the requests near them and answer one question. A yes turns the request into a match.",
    ui: (
      <div className="card">
        <p className="card-q row-in" style={{ "--i": 0 } as React.CSSProperties}>Do we have 30 spare calculators?</p>
        <div className="card-yn row-in" style={{ "--i": 1 } as React.CSSProperties}>
          <span className="pill-btn light press">Yes, we do</span>
          <span className="pill-btn">Not right now</span>
        </div>
        <p className="card-note"><span className="flip"><span className="flip-from">Waiting for an answer</span><span className="flip-to">Matched with Room 12</span></span></p>
      </div>
    ),
  },
  {
    title: "Ship it with FedEx",
    body: "The giving school opens a FedEx link with everything already filled out, and pays FedEx directly.",
    ui: (
      <div className="card">
        <Row k="From" v="School with extra" i={0} />
        <Row k="To" v="Room 12" i={1} />
        <Row k="Carrier" v="FedEx" i={2} />
        <Flip k="Label" from="Not created" to="Prefilled" i={3} />
      </div>
    ),
  },
  {
    title: "Delivered to the classroom",
    body: "The box arrives at the room that asked for it, and the request closes.",
    ui: (
      <div className="card">
        <Row k="Request" v="30 calculators" i={0} />
        <Flip k="Received" from="0 of 30" to="30 of 30" i={1} />
        <Flip k="Status" from="In transit" to="Delivered" i={2} />
      </div>
    ),
  },
  {
    title: "Volunteers carry it forward",
    body: "Once Forsemus is a registered 501(c)(3), volunteers who distribute supplies earn service hours.",
    ui: (
      <div className="card">
        <Row k="Pick up" v="School with extra" i={0} />
        <Row k="Drop off" v="Room 12" i={1} />
        <Flip k="Hours" from="Pending" to="Logged to your record" i={2} />
      </div>
    ),
  },
];

const TRUST: FrameItem[] = [
  {
    tab: "School email",
    icon: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="3.5" width="12" height="9" rx="1.5" /><path d="m2.5 4.5 5.5 4 5.5-4" /></svg>,
    title: "School email addresses",
    body: "Accounts are tied to the school's own domain, so a personal inbox cannot post a request.",
    ui: (
      <div className="card">
        <Row k="Email" v="name@yourschool.org" tone="mono" />
        <Row k="Domain" v="Matches a registered school" />
        <Row k="Status" v="Verified" />
      </div>
    ),
  },
  {
    tab: "School code",
    icon: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M3 6h10M3 10h10M6.5 2.5 5.5 13.5M10.5 2.5l-1 11" /></svg>,
    title: "Official school codes",
    body: "In places like India, every school already has a code in the government system. A business or a scammer cannot make one up.",
    ui: (
      <div className="card">
        <Row k="School code" v="2716 0405 118" tone="mono" />
        <Row k="Registry" v="Found in the government system" />
        <Row k="Status" v="Verified" />
      </div>
    ),
  },
  {
    tab: "FedEx",
    icon: <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 5 8 2.5 13.5 5v6L8 13.5 2.5 11z" /><path d="M2.5 5 8 7.5 13.5 5M8 7.5v6" /></svg>,
    title: "Shipping through FedEx",
    body: "Forsemus never collects a shipping payment. The giving school pays FedEx, a company it already trusts.",
    ui: (
      <div className="card">
        <Row k="Link" v="fedex.com" tone="mono" />
        <Row k="Paid to" v="FedEx, directly" />
        <Row k="Label" v="Prefilled" />
      </div>
    ),
  },
];

const FAQ: [string, string][] = [
  ["What is Forsemus?", "A nonprofit platform that connects under-resourced schools with nearby schools that have supplies to spare, like books, pens, pencils and technology."],
  ["Who can post a request?", "A teacher, a parent or a school administrator. Requests are made for a class or the whole school, never for one person."],
  ["How do you know a school is real?", "Every school signs up with its own school email domain, or with an official school code that already exists in the government system."],
  ["Who pays for shipping?", "The giving school. It opens a prefilled FedEx link and pays FedEx directly. Forsemus never handles shipping payments."],
  ["Is Forsemus a 501(c)(3)?", "Not yet. Registering is the next step, so volunteers can earn service hours for distributing supplies."],
];

export default function Home() {
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="nav">
        <div className="wrap nav-row">
          <a href="#top" className="brand"><Mark />Forsemus</a>
          <nav className="nav-links" aria-label="Main">
            <a href="#how">How it works</a>
            <a href="#trust">Trust</a>
            <a href="#faq">FAQ</a>
          </nav>
          <a href="/post" className="btn btn-light btn-sm">Post a need</a>
        </div>
      </header>

      <main id="main">
        <section id="top" className="hero wrap" aria-labelledby="hero-title">
          <h1 id="hero-title" className="h-hero">We move spare school supplies<br /><span className="muted">to the students who need them.</span></h1>
          <p className="hero-sub">Books, pens, pencils and technology, from a school nearby with extra to a classroom that has none.</p>
          <div className="actions">
            <a href="/post" className="btn btn-light">Post a need</a>
            <a href="/requests" className="btn btn-ghost">Offer supplies</a>
          </div>
          <HeroParticles />
        </section>

        <section id="how" className="section wrap" aria-labelledby="how-title">
          <StickySteps
            items={STEPS}
            heading={<h2 id="how-title" className="ss-title"><b>How it works.</b> A classroom asks, a school with extra says yes, and FedEx carries it across town.</h2>}
          />
        </section>

        <section id="trust" className="band" aria-labelledby="trust-title">
          <div className="wrap">
            <h2 id="trust-title" className="statement"><b>Only real schools.</b> A business or a scammer cannot post a request.</h2>
            <TabbedFrame items={TRUST} label="How schools are verified" />
          </div>
        </section>

        <section id="faq" className="section wrap" aria-labelledby="faq-title">
          <h2 id="faq-title" className="statement"><b>Questions?</b></h2>
          <Faq items={FAQ} />
        </section>

        <section id="start" className="band band-panel cta" aria-labelledby="cta-title">
          <div className="wrap">
            <h2 id="cta-title" className="h-xl">Get your classroom what it needs</h2>
            <p className="cta-sub">Post what your class is missing, or offer what your school has to spare.</p>
            <div className="actions">
              <a href="/post" className="btn btn-light">Post a need</a>
              <a href="/requests" className="btn btn-ghost">Offer supplies</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer wrap">
        <a href="#top" className="brand"><Mark />Forsemus</a>
        <span>A nonprofit project working toward 501(c)(3) registration.</span>
      </footer>
    </>
  );
}
