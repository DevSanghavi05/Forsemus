"use client";

import { useState, type ReactNode } from "react";

export type FrameItem = { tab: string; title: string; body: string; ui: ReactNode; icon?: ReactNode };

/* Pill tabs over one framed, dot-grid stage. The caption under the stage explains the active tab. */
export function TabbedFrame({ items, label }: { items: FrameItem[]; label: string }) {
  const [i, setI] = useState(0);
  const t = items[i];
  return (
    <div className="tf">
      <div className="tf-tabs" role="tablist" aria-label={label}>
        {items.map((x, k) => (
          <button key={x.tab} role="tab" aria-selected={k === i} className="tf-tab" data-on={k === i} onClick={() => setI(k)}>
            {x.icon && <span className="tf-ico">{x.icon}</span>}
            {x.tab}
          </button>
        ))}
      </div>
      <div className="frame" role="tabpanel">
        <div className="stage">
          <div className="stage-inner" key={i}>{t.ui}</div>
        </div>
        <div className="caption" key={"c" + i}>
          <b>{t.title}</b>
          <span>{t.body}</span>
        </div>
      </div>
    </div>
  );
}
