import type { Metadata } from "next";
import Image from "next/image";
import { Newsreader } from "next/font/google";
import { AskRoot, DockAsk, HeroAsk, PostButton } from "./components/portal/ask";
import { Menu, Reveal } from "./components/portal/motion";
import { Steps } from "./components/portal/steps";
import "./portal.css";

const serif = Newsreader({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-serif" });

export const metadata: Metadata = {
  title: "Forsemus",
  description: "Tell schools nearby what your classroom needs. A school with extra says yes and ships it.",
};

/* The mark: a serif-cut F whose middle bar hands a parcel onward, one school to the next. */
const Mark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className="ng-mark">
    <path d="M5 4h21.5v6.5h-3.2L22 7.6h-9.5v6.9h5.5v4h-5.5V25l3 1.6V28H5v-1.4l2.5-1.6V7L5 5.4z" fill="currentColor" />
    <rect x="21" y="14.5" width="5.5" height="4" rx="0.8" fill="#0066c5" />
  </svg>
);

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7" /></svg>
);

const MENU = [
  { href: "#top", label: "Post a need", note: "Describe what your class is missing" },
  { href: "#ng-how", label: "How it works", note: "Five steps from request to delivery" },
  { href: "#ng-trust", label: "Verification", note: "Only real schools can post" },
  { href: "#ng-ship", label: "Shipping", note: "A prefilled FedEx label" },
  { href: "#ng-next", label: "What comes next", note: "Volunteer service hours" },
  { href: "/new", label: "Previous design", note: "The earlier Forsemus page" },
];

/* Small request cards scattered across the dark tile in the first feature row. */
const NEEDS: [string, string, string][] = [
  ["30 calculators", "Room 12, Lincoln Elementary", "l1"],
  ["45 novels", "8th grade, Hillcrest Middle", "l2"],
  ["Colored pencils", "Art room, Ridgeview", "l3"],
  ["6 Chromebooks", "Library, Eastside High", "l4"],
  ["40 notebooks", "Grade 3, Oak Park", "l5"],
  ["Glue sticks", "Kindergarten, Maple", "l6"],
  ["Graph paper", "Room 4, Westfield High", "l7"],
];

export default function NewHome() {
  return (
    <div className={`ng ${serif.variable}`}>
      <AskRoot>
        <a className="ng-skip" href="#ng-main">Skip to content</a>

        <div className="ng-hero-wrap" id="top">
          <section className="ng-hero" aria-labelledby="ng-title">
            <header className="ng-head">
              <a href="#top" className="ng-logo" aria-label="Forsemus home"><Mark />Forsemus</a>
              <Menu links={MENU} />
            </header>
            <h1 id="ng-title" className="ng-h1">Ask the school next door</h1>
            <p className="ng-sub">Whatever your classroom needs, a school nearby may have extra.</p>
            <HeroAsk />
          </section>
        </div>

        <main id="ng-main">
          <section className="ng-statement" aria-label="What Forsemus does">
            <Reveal
              className="ng-display"
              parts={[
                "Forsemus",
                <span key="a" className="ng-inline-go" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h12M11 5l5 5-5 5" /></svg></span>,
                "connects a classroom that needs supplies with a school nearby that has extra. It only works with",
                <span key="b" className="ng-inline-faces" aria-hidden="true">
                  <Image src="/photos/classroom.webp" alt="" width={96} height={96} sizes="96px" />
                  <Image src="/photos/whole-school.webp" alt="" width={96} height={96} sizes="96px" />
                  <Image src="/photos/books.webp" alt="" width={96} height={96} sizes="96px" />
                </span>,
                "verified schools, costs nothing to use and ships by",
                <span key="c" className="ng-inline-box" aria-hidden="true"><Image src="/photos/notebook.webp" alt="" width={96} height={96} sizes="96px" /></span>,
                "FedEx.",
              ]}
            />
          </section>

          <Steps />

          <section className="ng-promo-wrap" aria-labelledby="ng-promo-title">
            <div className="ng-promo">
              <div className="ng-promo-copy">
                <h2 id="ng-promo-title" className="ng-h2">Get what your class needs.<br />From a school nearby.</h2>
                <div className="ng-promo-actions">
                  <PostButton>Post a need</PostButton>
                  <a className="ng-link" href="#ng-how">Learn more</a>
                </div>
              </div>
              <div className="ng-promo-art" aria-hidden="true">
                <div className="ng-parcel">
                  <Image src="/photos/pencils.webp" alt="" fill sizes="320px" />
                </div>
                <div className="ng-parcel-tag">
                  <span>Room 12</span>
                  <b>30 of 30 delivered</b>
                </div>
              </div>
            </div>
          </section>

          <div className="ng-features">
            <section className="ng-feature" id="ng-what" aria-labelledby="ng-f1">
              <div className="ng-tile ng-tile-dark" aria-hidden="true">
                {NEEDS.map(([item, where, pos]) => (
                  <div key={item} className={`ng-need ${pos}`}><b>{item}</b><span>{where}</span></div>
                ))}
              </div>
              <div className="ng-feature-copy">
                <h2 id="ng-f1" className="ng-h2">Every school nearby.<br />One list.</h2>
                <p>No more emailing from school to school. A teacher, parent or administrator posts a request once, and every school nearby can see it.</p>
                <a className="ng-more" href="#ng-how">See how it works</a>
              </div>
            </section>

            <section className="ng-feature" id="ng-trust" aria-labelledby="ng-f2">
              <div className="ng-tile ng-tile-night" aria-hidden="true">
                <svg className="ng-stars" viewBox="0 0 436 436">
                  {[[40,60],[92,30],[150,84],[210,40],[300,70],[380,36],[60,150],[340,140],[400,200],[30,260],[120,230],[260,120],[380,300],[80,360],[200,380],[320,390],[160,300],[250,260]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" />)}
                </svg>
                <span className="ng-seal">
                  <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="8" width="22" height="16" rx="2.5" /><path d="m6 10 10 7 10-7" /></svg>
                </span>
                <span className="ng-verified"><Check />lincoln.k12.org verified</span>
              </div>
              <div className="ng-feature-copy">
                <h2 id="ng-f2" className="ng-h2">Only real schools<br />can post.</h2>
                <p>Every school signs up with its own school email domain or an official school code. A business or a scammer cannot post a request.</p>
                <a className="ng-more" href="/new#trust">Learn about verification</a>
              </div>
            </section>

            <section className="ng-feature" id="ng-ship" aria-labelledby="ng-f3">
              <div className="ng-tile ng-tile-light" aria-hidden="true">
                <div className="ng-label">
                  <div className="ng-label-top"><span>Shipping label</span><b>Prefilled</b></div>
                  <div className="ng-label-row"><span>From</span><b>Westfield High School</b></div>
                  <div className="ng-label-row"><span>To</span><b>Room 12, Lincoln Elementary</b></div>
                  <div className="ng-label-row"><span>Contents</span><b>30 calculators</b></div>
                  <div className="ng-label-row"><span>Paid by</span><b>Westfield High, to FedEx</b></div>
                  <div className="ng-label-bars">
                    {Array.from({ length: 34 }, (_, n) => <i key={n} style={{ width: [2, 1, 3, 1, 2, 4][n % 6] }} />)}
                  </div>
                </div>
              </div>
              <div className="ng-feature-copy">
                <h2 id="ng-f3" className="ng-h2">Shipping,<br />already filled out.</h2>
                <p>The school giving supplies opens a prefilled FedEx link and pays FedEx directly. Forsemus never handles the money.</p>
                <a className="ng-more" href="/new#faq">Who pays for shipping</a>
              </div>
            </section>
          </div>

          <section className="ng-next" id="ng-next" aria-labelledby="ng-next-title">
            <h2 id="ng-next-title" className="ng-h2-serif">Service hours are next.</h2>
            <p className="ng-next-sub">Forsemus is working toward 501(c)(3) status, so students who carry supplies across town can earn volunteer hours.</p>
            <a className="ng-btn ng-btn-soft" href="/new#faq">See what&rsquo;s ahead</a>

            <div className="ng-cards" aria-hidden="true">
              <div className="ng-cards-stage">
                <div className="ng-card c1">
                  <p className="ng-card-t">Schools near 94110</p>
                  <svg className="ng-map" viewBox="0 0 240 150">
                    <rect width="240" height="150" fill="#e9eef2" />
                    <path d="M0 40h240M0 98h240M62 0v150M150 0v150M200 0l-60 150" stroke="#fff" strokeWidth="7" fill="none" />
                    <path d="M0 120c50-10 90 10 140-6s70-20 100-14" stroke="#cfe0ee" strokeWidth="10" fill="none" />
                    <rect x="80" y="54" width="48" height="30" rx="3" fill="#dfe8d5" />
                    <g fill="#002664"><circle cx="62" cy="40" r="7" /><circle cx="150" cy="98" r="7" /><circle cx="188" cy="40" r="7" /></g>
                    <g fill="#fff"><circle cx="62" cy="40" r="2.5" /><circle cx="150" cy="98" r="2.5" /><circle cx="188" cy="40" r="2.5" /></g>
                  </svg>
                </div>
                <div className="ng-card c2">
                  <p className="ng-card-t">What can your school give?</p>
                  <ul className="ng-checks">
                    <li><span>Calculators</span><em>30</em><b className="on"><Check /></b></li>
                    <li><span>Novels</span><em>45</em><b className="on"><Check /></b></li>
                    <li><span>Chromebooks</span><em>6</em><b /></li>
                  </ul>
                  <span className="ng-mini-btn">Offer supplies</span>
                </div>
                <div className="ng-card c3">
                  <p className="ng-card-t">Log volunteer hours</p>
                  <div className="ng-kv"><span>Pick up</span><b>Westfield High, 2:30 pm</b></div>
                  <div className="ng-kv"><span>Drop off</span><b>Lincoln Elementary</b></div>
                  <div className="ng-kv"><span>Hours</span><b>1.5</b></div>
                  <span className="ng-mini-btn">Log hours</span>
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="ng-foot">
          <p className="ng-word" aria-hidden="true">Forsemus</p>
          <div className="ng-foot-row">
            <p className="ng-foot-l"><Mark /><span>A nonprofit project<br />for schools</span></p>
            <p className="ng-foot-c">
              <svg viewBox="0 0 24 64" aria-hidden="true" className="ng-laurel"><path d="M18 62C6 50 4 30 12 4" /><path d="M13 12c-5-1-7-4-7-7 4 0 7 3 7 7zM11 22c-5 0-8-3-8-6 4-1 8 2 8 6zM10 33c-5 1-8-2-9-5 4-1 8 1 9 5zM11 44c-4 2-8 0-9-3 4-2 8-1 9 3zM14 54c-4 3-8 2-10-1 4-2 8-2 10 1z" /></svg>
              <b>Every school nearby,<br />working together</b>
              <svg viewBox="0 0 24 64" aria-hidden="true" className="ng-laurel ng-laurel-r"><path d="M18 62C6 50 4 30 12 4" /><path d="M13 12c-5-1-7-4-7-7 4 0 7 3 7 7zM11 22c-5 0-8-3-8-6 4-1 8 2 8 6zM10 33c-5 1-8-2-9-5 4-1 8 1 9 5zM11 44c-4 2-8 0-9-3 4-2 8-1 9 3zM14 54c-4 3-8 2-10-1 4-2 8-2 10 1z" /></svg>
            </p>
            <p className="ng-foot-r">Working toward<br />501(c)(3) registration</p>
          </div>
          <nav className="ng-foot-links" aria-label="Footer">
            <a href="/new">Previous design</a>
            <a href="#ng-how">How it works</a>
            <a href="/new#faq">FAQ</a>
          </nav>
          <span id="ng-foot-end" className="ng-foot-end" />
        </footer>

        <DockAsk />
      </AskRoot>
    </div>
  );
}
