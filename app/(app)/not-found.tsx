import Link from "next/link";

export default function NotFound() {
  return (
    <section className="fa-page fa-narrow">
      <h1 className="fa-h1">Not found</h1>
      <p className="fa-sub">This request may have been removed, or the link is wrong.</p>
      <Link className="ng-btn" href="/requests">See open requests</Link>
    </section>
  );
}
