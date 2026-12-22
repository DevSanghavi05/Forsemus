"use client";

import { useEffect, useRef, useState } from "react";

/* Header menu: a full panel that traps the page behind it, closes on Escape or on any link. */
export function Menu({ links }: { links: { href: string; label: string; note: string }[] }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.key !== "Tab" || !panel.current) return;
      const f = [...panel.current.querySelectorAll<HTMLElement>("a, button")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener("keydown", onKey);
    const b = btn.current;
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); b?.focus(); };
  }, [open]);

  return (
    <>
      <button ref={btn} type="button" className="ng-menu-btn" aria-expanded={open} aria-controls="ng-menu" onClick={() => setOpen(true)}>Menu</button>
      <div id="ng-menu" ref={panel} className="ng-menu" data-open={open} inert={!open} role="dialog" aria-modal="true" aria-label="Menu">
        <div className="ng-menu-top">
          <span className="ng-menu-title">Forsemus</span>
          <button type="button" className="ng-menu-btn" onClick={() => setOpen(false)}>Close</button>
        </div>
        <nav aria-label="Menu">
          {links.map(l => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              <span>{l.label}</span>
              <small>{l.note}</small>
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}

/* Scroll reveals for the home page. Marks the page as animated only when motion is allowed, so without
   JavaScript or with reduced motion everything simply shows. Each [data-reveal] plays once. */
export function Reveals() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.querySelector<HTMLElement>(".ng");
    if (!root) return;
    root.dataset.anim = "";
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      (e.target as HTMLElement).dataset.in = "";
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -10% 0px" });
    root.querySelectorAll("[data-reveal]").forEach(el => io.observe(el));
    return () => io.disconnect();
  }, []);
  return null;
}
