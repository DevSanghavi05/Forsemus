"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";

/* A statement that sharpens word by word as it scrolls up through the viewport.
   Parts are either plain text (split into words) or an inline graphic that reveals in turn. */
export function Reveal({ parts, className }: { parts: (string | ReactNode)[]; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const units = [...root.querySelectorAll<HTMLElement>("[data-u]")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      units.forEach(u => u.setAttribute("data-on", ""));
      return;
    }
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const vh = innerHeight;
      // 0 when the top of the statement reaches 85% of the viewport, 1 when its bottom reaches 55%.
      const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.3)));
      const lit = Math.round(p * units.length);
      units.forEach((u, n) => u.toggleAttribute("data-on", n < lit));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => { removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <p ref={ref} className={className}>
      {parts.map((part, n) =>
        typeof part === "string"
          ? part.split(/(\s+)/).map((w, k) => (w.trim() ? <span key={`${n}-${k}`} data-u className="ng-w">{w}</span> : <Fragment key={`${n}-${k}`}>{w}</Fragment>))
          : <span key={n} data-u className="ng-w ng-w-art">{part}</span>,
      )}
    </p>
  );
}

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
