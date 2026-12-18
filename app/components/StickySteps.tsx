"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type StepItem = { title: string; body: string; ui: ReactNode };

/* Sticky side: the step list stays put on the left while each step scrolls by on the right. */
export function StickySteps({ heading, items }: { heading: ReactNode; items: StepItem[] }) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div className="ss c-ink">
      <div className="ss-side">
        {heading}
        <ol className="ss-list">
          {items.map((s, i) => (
            <li key={s.title} data-on={i === active} data-done={i < active}>
              <a href={`#step-${i + 1}`}><span className="ss-n">{i + 1}</span>{s.title}</a>
            </li>
          ))}
        </ol>
      </div>
      <div className="ss-main">
        {items.map((s, i) => (
          <article key={s.title} id={`step-${i + 1}`} className="ss-step" data-i={i} data-active={i <= active} ref={(el) => { refs.current[i] = el; }}>
            <div className="frame">
              <div className="stage">{s.ui}</div>
            </div>
            <div className="ss-copy">
              <span className="ss-n">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
