import { Newsreader } from "next/font/google";
import Link from "next/link";
import { Mark } from "../components/portal/mark";
import { dbConfigured } from "@/lib/db";
import { viewer } from "@/lib/session";
import { signOut } from "../actions";
import "../portal.css";
import "../app.css";

const serif = Newsreader({ subsets: ["latin"], axes: ["opsz"], display: "swap", variable: "--font-serif" });

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const v = await viewer();
  return (
    <div className={`ng fa ${serif.variable}`}>
      <a className="ng-skip" href="#fa-main">Skip to content</a>
      <header className="fa-head">
        <Link href="/" className="ng-logo" aria-label="Forsemus home"><Mark />Forsemus</Link>
        <nav className="fa-nav" aria-label="App">
          <Link href="/requests">Requests</Link>
          {v ? (
            <>
              <Link href="/dashboard">{v.school ? "Your school" : "Set up"}</Link>
              {v.admin && <Link href="/admin">Review</Link>}
              <form action={signOut} className="fa-nav-out"><button type="submit" className="fa-navbtn">Sign out</button></form>
            </>
          ) : (
            <Link href="/signin">Sign in</Link>
          )}
          <Link href="/post" className="ng-btn fa-btn-sm">Post a need</Link>
        </nav>
      </header>
      <main id="fa-main" className="fa-main">
        {dbConfigured() ? children : <Offline />}
      </main>
      <footer className="fa-foot">
        <span>Forsemus, a nonprofit project for schools. Working toward 501(c)(3) registration.</span>
        <nav aria-label="Footer"><Link href="/">Home</Link><Link href="/#ng-how">How it works</Link><Link href="/new#faq">FAQ</Link></nav>
      </footer>
    </div>
  );
}

function Offline() {
  return (
    <section className="fa-page fa-narrow">
      <h1 className="fa-h1">Almost ready</h1>
      <p className="fa-sub">Forsemus is being connected to its database. Posting and offering supplies open as soon as that is done.</p>
      <Link className="ng-btn" href="/">Back to the home page</Link>
    </section>
  );
}
