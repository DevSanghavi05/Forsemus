"use client";

import { useEffect, useRef } from "react";

/* A paper plane loops once through the closing blue panel when it scrolls into view, drawing a contrail
   behind it, then leaves through the top corner. It plays a single time; with reduced motion only the
   finished contrail shows. Wide and tall routes are drawn for the panel's desktop and phone shapes,
   each around the copy rather than through it. */
const ROUTES = {
  wide: { box: "0 0 1416 581", d: "M-120 520C80 500 180 420 210 330C240 240 190 170 140 200C90 230 120 310 200 300C380 290 440 560 720 556C980 552 1180 480 1250 330C1310 200 1380 80 1560 -40" },
  tall: { box: "0 0 366 551", d: "M-60 530C60 545 170 540 240 525C300 512 330 480 300 468C268 456 262 510 316 512C380 514 372 300 350 200C330 120 300 40 420 -30" },
};

function Route({ kind }: { kind: keyof typeof ROUTES }) {
  const ref = useRef<SVGSVGElement>(null);
  const { box, d } = ROUTES[kind];

  useEffect(() => {
    const svg = ref.current;
    const motion = svg?.querySelector("animateMotion");
    if (!svg || !motion) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { svg.dataset.state = "done"; return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      svg.dataset.state = "fly";
      motion.beginElement();
    }, { threshold: 0.6 });
    io.observe(svg);
    return () => io.disconnect();
  }, []);

  return (
    <svg ref={ref} className={`ng-flight ng-flight-${kind}`} viewBox={box} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <mask id={`ng-flight-${kind}-reveal`} maskUnits="userSpaceOnUse" x="-200" y="-100" width="1900" height="800">
          <path className="ng-flight-wipe" d={d} pathLength={1} />
        </mask>
      </defs>
      <g mask={`url(#ng-flight-${kind}-reveal)`}>
        <path className="ng-flight-haze" d={d} />
        <path id={`ng-flight-${kind}-route`} className="ng-flight-trail" d={d} />
      </g>
      <g className="ng-flight-plane">
        <path d="M30 0-24-20l10 20-10 20z" />
        <path className="ng-flight-wing" d="M30 0-14 0-24 20z" />
        <animateMotion dur="4s" begin="indefinite" fill="freeze" rotate="auto" calcMode="spline" keyTimes="0;1" keySplines="0.4 0 0.2 1">
          <mpath href={`#ng-flight-${kind}-route`} />
        </animateMotion>
      </g>
    </svg>
  );
}

export function Flight() {
  return (
    <div className="ng-flight-layer">
      <Route kind="wide" />
      <Route kind="tall" />
    </div>
  );
}
