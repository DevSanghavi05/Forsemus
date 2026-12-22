"use client";

import { useEffect, useRef, useState } from "react";

/* A paper plane loops once through the closing blue panel when it scrolls into view, drawing a contrail
   behind it, then comes to rest just inside the top right corner. It plays a single time; with reduced
   motion the plane is already parked at the end of its finished contrail. Wide and tall routes are drawn
   for the panel's desktop and phone shapes, each around the copy rather than through it. The drawing is
   scaled to cover the panel, which crops a different strip at every width, so the last leg is aimed at
   the corner that is actually visible. */
const ROUTES = {
  wide: { w: 1416, h: 581, body: "M-120 520C80 500 180 420 210 330C240 240 190 170 140 200C90 230 120 310 200 300C380 290 440 560 720 556C980 552 1180 480 1250 330", bend: "1290 220" },
  tall: { w: 366, h: 551, body: "M-60 530C60 545 170 540 240 525C300 512 330 480 300 468C268 456 262 510 316 512C380 514 372 300 350 200", bend: "330 140" },
};

function landing(kind: keyof typeof ROUTES, width = 0, height = 0) {
  const { w, h, body, bend } = ROUTES[kind];
  const scale = width && height ? Math.max(width / w, height / h) : 1;
  const right = (w + width / scale) / 2, top = (h - height / scale) / 2;
  const x = Math.round(right - 56), y = Math.round(top + 48);
  return `${body}C${bend} ${x - 40} ${y + 40} ${x} ${y}`;
}

const EASE = "0.4 0 0.2 1";

/* The contrail, revealed behind the plane by a mask stroke that grows along the same path */
function Trail({ id, d }: { id: string; d: string }) {
  return (
    <>
      <defs>
        <mask id={`${id}-reveal`} maskUnits="userSpaceOnUse" x="-200" y="-200" width="4000" height="2000">
          <path className="ng-flight-wipe" d={d} pathLength={1} />
        </mask>
      </defs>
      <g mask={`url(#${id}-reveal)`}>
        <path className="ng-flight-haze" d={d} />
        <path id={`${id}-route`} className="ng-flight-trail" d={d} />
      </g>
    </>
  );
}

const PLANE = (
  <>
    <path d="M30 0-24-20l10 20-10 20z" />
    <path className="ng-flight-wing" d="M30 0-14 0-24 20z" />
  </>
);

/* One plane flies the route; a twin is parked at its end, placed by settle() so it follows the route as the panel resizes */
function Plane({ id, dur }: { id: string; dur: number }) {
  return (
    <>
      <g className="ng-flight-plane ng-flight-parked">{PLANE}</g>
      <g className="ng-flight-plane ng-flight-flyer">
        {PLANE}
        <animateMotion dur={`${dur}ms`} begin="indefinite" fill="freeze" rotate="auto" calcMode="spline" keyTimes="0;1" keySplines={EASE}>
          <mpath href={`#${id}-route`} />
        </animateMotion>
      </g>
    </>
  );
}

/* Shows the finished contrail with the plane parked at its end, pointing the way it was flying */
function settle(svg: SVGSVGElement) {
  const route = svg.querySelector<SVGPathElement>(".ng-flight-trail");
  const parked = svg.querySelector(".ng-flight-parked");
  if (!route || !parked) return;
  const n = route.getTotalLength(), a = route.getPointAtLength(n), b = route.getPointAtLength(n - 1);
  parked.setAttribute("transform", `translate(${a.x} ${a.y}) rotate(${(Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI})`);
  svg.dataset.state = "done";
}

/* Flies the plane once, then hands over to the parked twin at the same spot */
function launch(svg: SVGSVGElement, dur: number) {
  svg.dataset.state = "fly";
  svg.querySelector("animateMotion")?.beginElement();
  return window.setTimeout(() => settle(svg), dur + 100);
}

/* Keeps a parked plane on the end of its route whenever the route is redrawn */
function useResettle(ref: React.RefObject<SVGSVGElement | null>, d?: string) {
  useEffect(() => {
    const svg = ref.current;
    if (svg?.dataset.state === "done") settle(svg);
  }, [ref, d]);
}

function Route({ kind }: { kind: keyof typeof ROUTES }) {
  const ref = useRef<SVGSVGElement>(null);
  const [d, setD] = useState(() => landing(kind));
  const { w, h } = ROUTES[kind];

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      if (width) setD(landing(kind, width, height));
    });
    ro.observe(svg);
    let timer = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) settle(svg);
      else timer = launch(svg, 4000);
    }, { threshold: 0.6 });
    io.observe(svg);
    return () => { ro.disconnect(); io.disconnect(); clearTimeout(timer); };
  }, [kind]);
  useResettle(ref, d);

  return (
    <svg ref={ref} className={`ng-flight ng-flight-${kind}`} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Trail id={`ng-flight-${kind}`} d={d} />
      <Plane id={`ng-flight-${kind}`} dur={4000} />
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

type Box = { x: number; y: number; w: number; h: number };

/* The hero route is drawn around the headline as it actually lays out: in from the left, a loop the loop
   in the sky above the words, then up to rest just inside the top right corner like the closing plane. Wide
   panels have room beside the headline, so the plane climbs out of the left gutter; phones keep the
   whole flight in the band above it. */
function heroRoute(w: number, t: Box) {
  const r = Math.min(46, t.y * 0.27);
  const ly = t.y * 0.46;
  const lx = t.x + t.w * 0.56;
  const sky = ly + r;
  const loop = `C${lx + 1.35 * r} ${sky} ${lx + 1.35 * r} ${ly - r} ${lx} ${ly - r}C${lx - 1.35 * r} ${ly - r} ${lx - 1.2 * r} ${sky} ${lx + 0.6 * r} ${sky}`;
  const exit = `C${lx + 4 * r} ${sky} ${w - 150} ${ly + r * 0.4} ${w - 56} ${Math.max(40, ly * 0.6)}`;
  if (t.x < 120) return `M-60 ${sky + 16}C${lx * 0.4} ${sky + 14} ${lx - 2 * r} ${sky} ${lx} ${sky}${loop}${exit}`;
  const low = t.y + t.h * 0.85;
  return `M-80 ${low}C${t.x * 0.45} ${low} ${t.x * 0.35} ${sky + 10} ${t.x + 40} ${sky + 10}C${(t.x + lx) / 2} ${sky + 10} ${lx - 2 * r} ${sky} ${lx} ${sky}${loop}${exit}`;
}

export function HeroFlight() {
  const ref = useRef<SVGSVGElement>(null);
  const [route, setRoute] = useState<{ box: string; d: string; dur: number } | null>(null);

  useEffect(() => {
    const svg = ref.current;
    const hero = svg?.closest<HTMLElement>(".ng-hero");
    const title = hero?.querySelector<HTMLElement>(".ng-h1");
    if (!svg || !hero || !title) return;
    let alive = true, dur = 0;
    const measure = () => {
      const p = hero.getBoundingClientRect(), b = title.getBoundingClientRect();
      const d = heroRoute(p.width, { x: b.left - p.left, y: b.top - p.top, w: b.width, h: b.height });
      dur ||= Math.min(4200, Math.max(3000, p.width * 3));
      setRoute({ box: `0 0 ${p.width} ${p.height}`, d, dur });
    };
    const ro = new ResizeObserver(measure);
    document.fonts.ready.then(() => {
      if (!alive) return;
      measure();
      ro.observe(hero);
    });
    return () => { alive = false; ro.disconnect(); };
  }, []);

  /* Takes off once the measured route is on the page, so the plane always has a path to follow */
  const dur = route?.dur;
  useEffect(() => {
    const svg = ref.current;
    if (!svg || !dur) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { settle(svg); return; }
    let timer = window.setTimeout(() => { timer = launch(svg, dur); }, 450);
    return () => clearTimeout(timer);
  }, [dur]);
  useResettle(ref, route?.d);

  return (
    <div className="ng-flight-layer">
      <svg
        ref={ref}
        className="ng-flight ng-flight-hero"
        viewBox={route?.box}
        style={route ? ({ "--dur": `${route.dur}ms` } as React.CSSProperties) : undefined}
        aria-hidden="true"
      >
        {route && <Trail id="ng-flight-hero" d={route.d} />}
        {route && <Plane id="ng-flight-hero" dur={route.dur} />}
      </svg>
    </div>
  );
}
