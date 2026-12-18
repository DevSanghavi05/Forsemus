"use client";

import Image from "next/image";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/* One shared "describe what your class needs" flow: the hero bar, the docked bar and every
   "Post a need" button feed the same draft dialog. */
type Ask = { submit: (text: string) => void; focus: () => void; heroRef: React.RefObject<HTMLInputElement | null> };
const AskCtx = createContext<Ask | null>(null);
const useAsk = () => {
  const ctx = useContext(AskCtx);
  if (!ctx) throw new Error("useAsk must be used inside <AskRoot>");
  return ctx;
};

const Arrow = () => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 10h12M11 5l5 5-5 5" />
  </svg>
);

export function AskRoot({ children }: { children: ReactNode }) {
  const heroRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [draft, setDraft] = useState("");

  const submit = useCallback((text: string) => {
    setDraft(text.trim());
    dialogRef.current?.showModal();
  }, []);

  const focus = useCallback(() => {
    const el = heroRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
  }, []);

  return (
    <AskCtx.Provider value={{ submit, focus, heroRef }}>
      {children}
      <dialog ref={dialogRef} className="ng-dialog" aria-labelledby="ng-dialog-title" onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        <div className="ng-dialog-body">
          <p className="ng-badge">Draft</p>
          <h2 id="ng-dialog-title">Here is your request.</h2>
          <dl className="ng-draft">
            <div><dt>Request</dt><dd>{draft}</dd></div>
            <div><dt>For</dt><dd>Your class</dd></div>
            <div><dt>Status</dt><dd>Not posted yet</dd></div>
          </dl>
          <ol className="ng-steps">
            <li><b>1</b>Verify your school with its email domain or official school code.</li>
            <li><b>2</b>Schools nearby see the request and answer yes if they have extra.</li>
            <li><b>3</b>The giving school ships it with a prefilled FedEx label.</li>
          </ol>
          <p className="ng-dialog-note">Posting opens when school verification launches. Nothing has been sent.</p>
          <div className="ng-dialog-actions">
            <button type="button" className="ng-btn" onClick={() => { dialogRef.current?.close(); focus(); }}>Keep editing</button>
            <a className="ng-link" href="/#how">See how it works</a>
          </div>
        </div>
      </dialog>
    </AskCtx.Provider>
  );
}

function AskForm({ variant, placeholder, inputRef, onFocusChange }: {
  variant: "hero" | "dock";
  placeholder: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  onFocusChange?: (focused: boolean, hasText: boolean) => void;
}) {
  const { submit } = useAsk();
  const [text, setText] = useState("");
  const empty = text.trim() === "";
  return (
    <form
      className={`ng-ask ng-ask-${variant}`}
      role="search"
      onSubmit={e => { e.preventDefault(); if (!empty) submit(text); }}
    >
      <label className="sr-only" htmlFor={`ng-ask-${variant}`}>Describe what your class needs</label>
      <input
        id={`ng-ask-${variant}`}
        ref={inputRef}
        value={text}
        onChange={e => setText(e.target.value)}
        onFocus={() => onFocusChange?.(true, !empty)}
        onBlur={() => onFocusChange?.(false, !empty)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="send"
      />
      <button type="submit" className="ng-send" aria-label="Draft this request" disabled={variant === "dock" && empty}>
        <Arrow />
      </button>
    </form>
  );
}

/* Hero: an example question and a photo rotate together until the visitor takes over. */
const SLIDES = [
  { q: "Our whole school needs books", src: "/photos/whole-school.webp", alt: "Smiling students sitting on a classroom floor with their school bags, waving at their teacher" },
  { q: "We need 30 calculators", src: "/photos/classroom.webp", alt: "Students in school uniforms smiling at their desks in a sunny classroom" },
  { q: "Spare novels for 8th grade?", src: "/photos/books.webp", alt: "Rows of used books stacked on their sides" },
  { q: "Our art room needs pencils", src: "/photos/pencils.webp", alt: "Colored pencils lying on blue and green paper" },
  { q: "Anyone have 40 notebooks?", src: "/photos/notebook.webp", alt: "A composition notebook and a green pencil on yellow paper" },
];

export function HeroAsk() {
  const { heroRef } = useAsk();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const running = !paused && !held && !reduced;
  useEffect(() => {
    if (!running) return;
    const id = setTimeout(() => setI(n => (n + 1) % SLIDES.length), 5200);
    return () => clearTimeout(id);
  }, [running, i]);

  const go = (d: number) => setI(n => (n + d + SLIDES.length) % SLIDES.length);
  const s = SLIDES[i];

  return (
    <div className="ng-stage">
      <div className="ng-frame">
        {SLIDES.map((x, n) => (
          <Image
            key={x.src}
            src={x.src}
            alt={n === i ? x.alt : ""}
            aria-hidden={n !== i}
            fill
            sizes="(max-width: 960px) 100vw, 890px"
            className="ng-slide"
            data-on={n === i}
            loading={n === 0 ? "eager" : "lazy"}
            fetchPriority={n === 0 ? "high" : "auto"}
          />
        ))}
        <AskForm
          variant="hero"
          inputRef={heroRef}
          placeholder={`Try ‘${s.q}’`}
          onFocusChange={(focused, hasText) => setHeld(focused || hasText)}
        />
      </div>
      <p className="sr-only" aria-live="polite">Example {i + 1} of {SLIDES.length}: {s.q}</p>
      <div className="ng-controls">
        <button type="button" className="ng-ctl" onClick={() => go(-1)} aria-label="Previous example">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
        </button>
        {!reduced && (
          <button type="button" className="ng-ctl" onClick={() => setPaused(p => !p)} aria-label={paused ? "Play the example questions" : "Pause the example questions"}>
            {paused
              ? <svg viewBox="0 0 16 16" aria-hidden="true"><path className="fill" d="M5 3.2v9.6L12.6 8z" /></svg>
              : <svg viewBox="0 0 16 16" aria-hidden="true"><path className="fill" d="M4.5 3h2.4v10H4.5zM9.1 3h2.4v10H9.1z" /></svg>}
          </button>
        )}
        <button type="button" className="ng-ctl" onClick={() => go(1)} aria-label="Next example">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </button>
      </div>
    </div>
  );
}

/* Docked bar: slides up once the hero bar has scrolled away, and stays clear of the footer. */
export function DockAsk() {
  const { heroRef } = useAsk();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const hero = heroRef.current;
    const foot = document.getElementById("ng-foot-end");
    if (!hero) return;
    let heroGone = false;
    let atEnd = false;
    const sync = () => setShow(heroGone && !atEnd);
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.target === hero) heroGone = !e.isIntersecting && e.boundingClientRect.top < 0;
        else atEnd = e.isIntersecting;
      }
      sync();
    });
    io.observe(hero);
    if (foot) io.observe(foot);
    return () => io.disconnect();
  }, [heroRef]);

  return (
    <div className="ng-dock" data-show={show} inert={!show}>
      <AskForm variant="dock" placeholder="Describe what your class needs…" />
    </div>
  );
}

export function PostButton({ className = "ng-btn", children }: { className?: string; children: ReactNode }) {
  const { focus } = useAsk();
  return <button type="button" className={className} onClick={focus}>{children}</button>;
}
