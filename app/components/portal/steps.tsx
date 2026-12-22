"use client";

import { useEffect, useRef, useState } from "react";

type Row = { k: string; v: string; to?: string };
type Step = { title: string; body: string; card: string; rows: Row[] };

/* Each step's card ends on a value that flips from its "before" to its "after" once the step is reached. */
const STEPS: Step[] = [
  {
    title: "Post what your class needs",
    body: "A teacher, parent or administrator asks for a class or the whole school. Requests go to a classroom, never to one person.",
    card: "New request",
    rows: [{ k: "Item", v: "Graphing calculators" }, { k: "Quantity", v: "30" }, { k: "For", v: "Room 12, Grade 8 math" }, { k: "Status", v: "Draft", to: "Posted" }],
  },
  {
    title: "Schools check their shelves",
    body: "Schools with extra see the requests near them and answer one question. A yes turns the request into a match.",
    card: "Do we have 30 spare calculators?",
    rows: [{ k: "Requested by", v: "Lincoln Elementary" }, { k: "Distance", v: "2.4 miles" }, { k: "Answer", v: "Waiting", to: "Yes, we do" }],
  },
  {
    title: "Ship it with FedEx",
    body: "The giving school opens a FedEx link with everything already filled out, and pays FedEx directly.",
    card: "Shipping label",
    rows: [{ k: "From", v: "Westfield High School" }, { k: "To", v: "Room 12, Lincoln Elementary" }, { k: "Carrier", v: "FedEx" }, { k: "Label", v: "Not created", to: "Prefilled" }],
  },
  {
    title: "Delivered to the classroom",
    body: "The box arrives at the room that asked for it, and the request closes.",
    card: "Request status",
    rows: [{ k: "Request", v: "30 calculators" }, { k: "Received", v: "0 of 30", to: "30 of 30" }, { k: "Status", v: "In transit", to: "Delivered" }],
  },
  {
    title: "Volunteers carry it forward",
    body: "Once Forsemus is a registered 501(c)(3), students who carry supplies across town earn service hours.",
    card: "Volunteer trip",
    rows: [{ k: "Pick up", v: "Westfield High, 2:30 pm" }, { k: "Drop off", v: "Lincoln Elementary" }, { k: "Hours", v: "Pending", to: "1.5 logged" }],
  },
];

/* Sticky side: the step list holds still on the left while each step scrolls by on the right. */
export function Steps() {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const io = new IntersectionObserver(
      es => es.forEach(e => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach(el => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section className="ng-steps-sec" id="ng-how" aria-labelledby="ng-how-title">
      <div className="ng-steps-side">
        <h2 id="ng-how-title" className="ng-h2" data-reveal="">How it works.</h2>
        <p className="ng-steps-lead" data-reveal="" style={{ "--d": "100ms" } as React.CSSProperties}>A classroom asks, a school with extra says yes, and FedEx carries it across town.</p>
        <ol className="ng-steps-list">
          {STEPS.map((s, i) => (
            <li key={s.title} data-on={i === active} data-done={i < active}>
              <a href={`#ng-step-${i + 1}`}><span className="ng-sn">{i + 1}</span>{s.title}</a>
            </li>
          ))}
        </ol>
      </div>
      <div className="ng-steps-main">
        {STEPS.map((s, i) => (
          <article key={s.title} id={`ng-step-${i + 1}`} className="ng-step" data-i={i} data-active={i <= active} ref={el => { refs.current[i] = el; }}>
            <div className="ng-step-tile">
              <div className="ng-step-card">
                <p className="ng-step-card-t">{s.card}</p>
                {s.rows.map((r, n) => (
                  <div key={r.k} className="ng-step-row" style={{ "--i": n } as React.CSSProperties}>
                    <span>{r.k}</span>
                    {r.to
                      ? <b className="ng-flip"><span className="ng-flip-from">{r.v}</span><span className="ng-flip-to">{r.to}</span></b>
                      : <b>{r.v}</b>}
                  </div>
                ))}
              </div>
            </div>
            <div className="ng-step-copy">
              <span className="ng-sn">{i + 1}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
