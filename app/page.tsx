import type { Metadata } from "next";
import { Newsreader } from "next/font/google";
import { AskRoot, DockAsk, HeroAsk, PostButton } from "./components/portal/ask";
import { Menu, Reveals } from "./components/portal/motion";
import { Steps } from "./components/portal/steps";
import { Mark } from "./components/portal/mark";
import { Flight, HeroFlight } from "./components/portal/flight";
import "./portal.css";

const serif = Newsreader({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Forsemus",
  description: "Tell schools nearby what your classroom needs. A school with extra says yes and ships it.",
};

const MENU = [
  { href: "/post", label: "Post a need", note: "Describe what your class is missing" },
  { href: "/requests", label: "Browse requests", note: "See what classrooms nearby need" },
  { href: "/signin", label: "Sign in", note: "With your school email" },
  { href: "#ng-how", label: "How it works", note: "Five steps from request to delivery" },
  { href: "#ng-supply", label: "What to ask for", note: "Pick a supply to start a request" },
  { href: "#ng-faq", label: "Questions", note: "Shipping, verification, who can post" },
  { href: "/new", label: "Previous design", note: "The earlier Forsemus page" },
];

/* Two ways in: the same page serves the class that asks and the school that gives. */
const SIDES = [
  {
    who: "Your class needs something",
    lines: ["Type what you need, like 30 calculators", "Sign in with your school email", "A school nearby says yes and ships it"],
    href: "/post", cta: "Post a need",
  },
  {
    who: "Your school has extra",
    lines: ["See what classrooms nearby are missing", "Say yes to the ones you can cover", "Ship with FedEx, address filled in"],
    href: "/requests", cta: "Browse requests",
  },
];

const SUPPLIES = ["Calculators", "Novels", "Chromebooks", "Colored pencils", "Notebooks", "Science kits", "Graph paper", "Backpacks", "Glue sticks", "Microscopes", "Picture books", "Headphones", "Rulers", "Art paper", "Lab goggles", "Dictionaries"];

/* The statement, split into words so it can resolve one word at a time. */
const words = (text: string, from = 0) =>
  text.split(" ").map((w, i) => <span key={i} className="ng-wd" style={{ "--i": from + i } as React.CSSProperties}>{w} </span>);
const SAY = "Forsemus connects a classroom that needs supplies with a school nearby that has extra.";
const SAY_MORE = "It only works with verified schools, costs nothing to use and ships by FedEx.";

const FAQ: [string, string][] = [
  ["Who can post a request?", "A teacher, a parent or a school administrator, signed in with a school email. Requests are made for a class or the whole school, never for one person."],
  ["How do you know a school is real?", "Schools signing in with a school-only email domain, like k12 or .edu, are verified at once. Everyone else, including schools that use an official school code, waits for a person to review it."],
  ["Who pays for shipping?", "The giving school. It gets the address and a FedEx link with everything filled out, and pays FedEx directly."],
  ["What if no school nearby has it?", "Your request stays open and visible to every verified school nearby until one says yes, or until you close it."],
  ["Can one school ask and give?", "Yes. Any verified school can post what its own classes need and say yes to requests from schools nearby."],
  ["Can students help?", "Soon. Once Forsemus is a registered 501(c)\u2060(3), students who carry supplies across town will earn service hours."],
];

export default function Home() {
  return (
    <div className={`ng ${serif.variable}`}>
      <AskRoot>
        <a className="ng-skip" href="#ng-main">Skip to content</a>

        <header className="ng-top" id="top">
          <a href="#top" className="ng-logo" aria-label="Forsemus home"><Mark />Forsemus</a>
          <nav className="ng-nav" aria-label="Main">
            <a href="#ng-how">How it works</a>
            <a href="/requests">Requests</a>
            <a href="#ng-faq">FAQ</a>
          </nav>
          <div className="ng-top-actions">
            <a className="ng-pill" href="/signin">Sign in</a>
            <PostButton className="ng-pill ng-pill-wide">Post a need</PostButton>
            <Menu links={MENU} />
          </div>
        </header>

        <div className="ng-hero-wrap">
          <section className="ng-hero" aria-labelledby="ng-title">
            <HeroFlight />
            <h1 id="ng-title" className="ng-h1">Ask the school next door</h1>
            <p className="ng-sub">Whatever your classroom needs, a school nearby may have extra.</p>
            <HeroAsk />
          </section>
        </div>

        <main id="ng-main">
          <section className="ng-statement" aria-label="What Forsemus does">
            <p className="ng-display" data-reveal="words">
              {words(SAY)}
              <span className="ng-display-more">{words(SAY_MORE, SAY.split(" ").length)}</span>
            </p>
          </section>

          <section className="ng-sides" aria-label="Two ways to use Forsemus">
            {SIDES.map((x, i) => (
              <div key={x.who} className="ng-side" data-reveal="" style={{ "--d": `${i * 120}ms` } as React.CSSProperties}>
                <h2 className="ng-h2">{x.who}</h2>
                <ol>
                  {x.lines.map((l, n) => <li key={l}><span className="ng-sn">{n + 1}</span>{l}</li>)}
                </ol>
                <a className="ng-btn" href={x.href}>{x.cta}</a>
              </div>
            ))}
          </section>

          <Steps />

          <section className="ng-supply-sec" id="ng-supply" aria-labelledby="ng-supply-title">
            <h2 id="ng-supply-title" className="ng-h2" data-reveal="">Ask for anything a classroom uses.</h2>
            <p className="ng-lead" data-reveal="" style={{ "--d": "100ms" } as React.CSSProperties}>Pick one to start a request.</p>
            <ul className="ng-supplies">
              {SUPPLIES.map((item, i) => (
                <li key={item} data-reveal="" style={{ "--d": `${(i % 4) * 60}ms` } as React.CSSProperties}>
                  <a href={`/post?item=${encodeURIComponent(item)}`}>
                    {item}
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M11 5l5 5-5 5" /></svg>
                  </a>
                </li>
              ))}
            </ul>
          </section>

          <section className="ng-faq" id="ng-faq" aria-labelledby="ng-faq-title">
            <h2 id="ng-faq-title" className="ng-h2" data-reveal="">Questions</h2>
            <dl className="ng-faq-list">
              {FAQ.map(([q, a], i) => (
                <div key={q} data-reveal="rule" style={{ "--d": `${(i % 2) * 140}ms` } as React.CSSProperties}>
                  <dt>{q}</dt>
                  <dd>{a}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="ng-cta-wrap">
            <section className="ng-cta" aria-labelledby="ng-cta-title">
              <Flight />
              <h2 id="ng-cta-title" className="ng-h2" data-reveal="">Get what your class needs.<br />From a school nearby.</h2>
              <p className="ng-sub" data-reveal="" style={{ "--d": "120ms" } as React.CSSProperties}>Free for every school. Students will earn service hours carrying supplies once Forsemus is a registered 501(c)(3).</p>
              <div className="ng-cta-actions" data-reveal="" style={{ "--d": "240ms" } as React.CSSProperties}>
                <PostButton className="ng-btn ng-btn-light">Post a need</PostButton>
                <a className="ng-cta-link" href="/requests">Browse requests</a>
              </div>
            </section>
          </div>
        </main>

        <footer className="ng-foot">
          <div className="ng-foot-row">
            <p className="ng-foot-brand"><span className="ng-logo"><Mark />Forsemus</span><span>A nonprofit project for schools, working toward 501(c)(3) registration.</span></p>
            <nav className="ng-foot-links" aria-label="Footer">
              <a href="/requests">Requests</a>
              <a href="/signin">Sign in</a>
              <a href="#ng-how">How it works</a>
              <a href="#ng-faq">FAQ</a>
            </nav>
          </div>
          <span id="ng-foot-end" className="ng-foot-end" />
        </footer>

        <DockAsk />
        <Reveals />
      </AskRoot>
    </div>
  );
}
