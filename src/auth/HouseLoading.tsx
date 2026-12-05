import type { CSSProperties } from "react";
import { stickerUrl } from "../stickers";

type Dot = { x: number; y: number };

function spiralDots(turns: number, count: number, spin = 0): Dot[] {
  return Array.from({ length: count }, (_, index) => {
    const t = index / Math.max(1, count - 1);
    const angle = spin + t * Math.PI * 2 * turns;
    const radius = 8 + t * 40;
    return { x: 50 + Math.cos(angle) * radius, y: 50 + Math.sin(angle) * radius };
  });
}

function Spiral({
  className,
  color,
  phase,
  turns,
  spin,
}: {
  className: string;
  color: string;
  phase: number;
  turns: number;
  spin: number;
}) {
  const dots = spiralDots(turns, 46, spin);
  const style = { "--step": `${(2.05 / dots.length).toFixed(3)}s`, "--phase": `${phase}s` } as CSSProperties;
  return (
    <svg className={`login-dots ${className}`} viewBox="0 0 100 100" aria-hidden style={style}>
      {dots.map((dot, index) => (
        <circle key={index} cx={dot.x} cy={dot.y} r={2.3} fill={color} style={{ ["--i" as string]: index }} />
      ))}
    </svg>
  );
}

const spirals = [
  { className: "dots-half-circle", color: "#e23b45", phase: 0, turns: 3.1, spin: 0.2 },
  { className: "dots-corner-blue", color: "#3b7fd4", phase: 0.7, turns: 2.8, spin: 1.1 },
  { className: "dots-star", color: "#e56b9a", phase: 0.9, turns: 3.4, spin: 0.4 },
  { className: "dots-square", color: "#3c9a62", phase: 0.35, turns: 2.6, spin: 2.2 },
  { className: "dots-diamond", color: "#e2b423", phase: 1.05, turns: 3.2, spin: 0.8 },
  { className: "dots-half-diamond", color: "#e2b423", phase: 1.25, turns: 2.4, spin: 1.6 },
  { className: "dots-extra dots-cloud-a", color: "#e2b423", phase: 0.3, turns: 3, spin: 0.5 },
  { className: "dots-extra dots-cloud-b", color: "#3c9a62", phase: 1.1, turns: 2.7, spin: 2.4 },
  { className: "dots-extra dots-cloud-c", color: "#3b7fd4", phase: 1.5, turns: 3.3, spin: 1.2 },
  { className: "dots-extra dots-ribbon", color: "#e23b45", phase: 0.85, turns: 2.5, spin: 0.9 },
  { className: "dots-extra dots-drop-a", color: "#e23b45", phase: 0.45, turns: 3.6, spin: 1.8 },
  { className: "dots-extra dots-drop-b", color: "#3b7fd4", phase: 1.25, turns: 2.9, spin: 0.3 },
  { className: "dots-extra dots-oval-a", color: "#3b7fd4", phase: 0.55, turns: 3.1, spin: 2.8 },
  { className: "dots-extra dots-pip-b", color: "#3c9a62", phase: 1.1, turns: 2.2, spin: 1.4 },
  { className: "dots-extra dots-ring-a", color: "#e2b423", phase: 0.8, turns: 3.5, spin: 0.6 },
  { className: "dots-extra dots-pip-c", color: "#e23b45", phase: 1.4, turns: 2.6, spin: 2.1 },
  { className: "dots-extra dots-wave", color: "#3c9a62", phase: 0.15, turns: 3, spin: 1 },
  { className: "dots-extra dots-pip-d", color: "#3c9a62", phase: 0.95, turns: 2.8, spin: 0.7 },
  { className: "dots-extra dots-ring-b", color: "#e23b45", phase: 1.6, turns: 3.2, spin: 2.6 },
  { className: "dots-extra dots-ring-c", color: "#3c9a62", phase: 0.5, turns: 2.4, spin: 1.9 },
  { className: "dots-extra dots-oval-b", color: "#3b7fd4", phase: 0.4, turns: 3.4, spin: 0.15 },
  { className: "dots-extra dots-pip-e", color: "#3b7fd4", phase: 0.65, turns: 2.7, spin: 2.9 },
  { className: "dots-extra dots-oval-c", color: "#3c9a62", phase: 1.5, turns: 3.1, spin: 1.3 },
];

function Lamp() {
  return (
    <svg className="table-lamp" viewBox="0 0 90 120" aria-hidden>
      <path d="M18 28h54l8 28H10L18 28z" fill="#fff1b8" stroke="#171717" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M45 56v28" stroke="#171717" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M28 92h34c4 0 6 4 4 8H24c-2-4 0-8 4-8z" fill="#f7f3ea" stroke="#171717" strokeWidth="3.5" strokeLinejoin="round" />
      <circle cx="45" cy="18" r="5" fill="#e2b423" stroke="#171717" strokeWidth="3" />
    </svg>
  );
}

function Shelf() {
  return (
    <svg className="table-shelf" viewBox="0 0 110 120" aria-hidden>
      <path d="M16 18h78M16 62h78M16 104h78" stroke="#171717" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 18v86M88 18v86" stroke="#171717" strokeWidth="4" strokeLinecap="round" />
      <rect x="30" y="28" width="14" height="28" rx="2" fill="#ffd6e6" stroke="#171717" strokeWidth="2.5" />
      <rect x="46" y="34" width="12" height="22" rx="2" fill="#d7ebff" stroke="#171717" strokeWidth="2.5" />
      <rect x="60" y="30" width="16" height="26" rx="2" fill="#fff1b8" stroke="#171717" strokeWidth="2.5" />
      <rect x="34" y="74" width="18" height="24" rx="2" fill="#d9f5d0" stroke="#171717" strokeWidth="2.5" />
      <rect x="56" y="70" width="20" height="28" rx="2" fill="#e5d9ff" stroke="#171717" strokeWidth="2.5" />
    </svg>
  );
}

export function HouseLoading() {
  const computer = stickerUrl("bunny-computer");
  const books = stickerUrl("book-stack");
  const coffee = stickerUrl("coffee-mug");

  return (
    <main className="login-stage house-loading">
      {spirals.map((spiral) => (
        <Spiral key={spiral.className} {...spiral} />
      ))}
      <div className="login-desk">
        <section className="login-card" aria-live="polite" aria-label="loading your house">
          <h2>loading your house…</h2>
        </section>
        <div className="house-table" aria-hidden>
          <div className="table-items">
            <Lamp />
            {computer ? <img className="table-computer" src={computer} alt="" /> : null}
            {books ? <img className="table-books" src={books} alt="" /> : null}
            <Shelf />
            {coffee ? <img className="table-coffee" src={coffee} alt="" /> : null}
          </div>
          <div className="table-top" />
          <div className="table-legs"><span /><span /></div>
        </div>
      </div>
    </main>
  );
}
