"use client";

import { useState } from "react";

/* Accordion: rows open and close with a smooth height transition. */
export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq">
      {items.map(([q, a], i) => {
        const on = open === i;
        return (
          <div className="faq-item" key={q} data-open={on}>
            <h3>
              <button
                className="faq-q"
                aria-expanded={on}
                aria-controls={`faq-a-${i}`}
                id={`faq-q-${i}`}
                onClick={() => setOpen(on ? null : i)}
              >
                {q}
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="chev">
                  <path d="m6 3.5 4.5 4.5L6 12.5" />
                </svg>
              </button>
            </h3>
            <div className="faq-a" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} inert={!on}>
              <div><p>{a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
