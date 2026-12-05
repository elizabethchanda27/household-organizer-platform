import type { ReactNode } from "react";
import type { Accessory } from "../types";
import { cx } from "../utils";

const INK = "#171717";

export function Bunny({
  size = 72,
  accessory = "none",
  shirt,
  pose = "head",
  className,
}: {
  size?: number;
  accessory?: Accessory;
  shirt?: string;
  pose?: "head" | "sit";
  className?: string;
}) {
  if (pose === "sit") {
    return (
      <svg className={className} width={size} height={size * 1.15} viewBox="0 0 120 150" aria-hidden>
        <ellipse cx="46" cy="38" rx="12" ry="26" fill="#fff" stroke={INK} strokeWidth="3" />
        <ellipse cx="74" cy="38" rx="12" ry="26" fill="#fff" stroke={INK} strokeWidth="3" />
        <ellipse cx="46" cy="40" rx="5" ry="14" fill="#ffd0dc" />
        <ellipse cx="74" cy="40" rx="5" ry="14" fill="#ffd0dc" />
        <circle cx="60" cy="62" r="28" fill="#fff" stroke={INK} strokeWidth="3" />
        <circle cx="50" cy="60" r="2.4" fill={INK} />
        <circle cx="70" cy="60" r="2.4" fill={INK} />
        <path d="M54 70 l6 5 6-5 M54 75 l6-5 6 5" fill="none" stroke={INK} strokeWidth="2" />
        <ellipse cx="60" cy="112" rx="34" ry="26" fill={shirt ?? "#fff"} stroke={INK} strokeWidth="3" />
        <ellipse cx="34" cy="128" rx="12" ry="8" fill="#fff" stroke={INK} strokeWidth="3" />
        <ellipse cx="86" cy="128" rx="12" ry="8" fill="#fff" stroke={INK} strokeWidth="3" />
        {shirt ? <path d="M40 100h40" stroke={INK} strokeWidth="3" /> : null}
      </svg>
    );
  }

  return (
    <svg className={className} width={size} height={size} viewBox="0 0 80 86" aria-hidden>
      <ellipse cx="28" cy="24" rx="9" ry="18" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="52" cy="24" rx="9" ry="18" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="28" cy="26" rx="4" ry="10" fill="#ffd0dc" />
      <ellipse cx="52" cy="26" rx="4" ry="10" fill="#ffd0dc" />
      <circle cx="40" cy="50" r="24" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <circle cx="32" cy="48" r="2.2" fill={INK} />
      <circle cx="48" cy="48" r="2.2" fill={INK} />
      <path d="M35 56 l5 4 5-4 M35 60 l5-4 5 4" fill="none" stroke={INK} strokeWidth="1.7" />
      {accessory === "sunglasses" ? (
        <g>
          <rect x="22" y="43" width="15" height="10" rx="3" fill={INK} />
          <rect x="43" y="43" width="15" height="10" rx="3" fill={INK} />
          <path d="M37 48h6" stroke={INK} strokeWidth="2" />
        </g>
      ) : null}
      {accessory === "headphones" ? (
        <g fill="none" stroke={INK} strokeWidth="2.4">
          <path d="M16 50a24 20 0 0 1 48 0" />
          <rect x="12" y="46" width="8" height="14" rx="3" fill="#fff" />
          <rect x="60" y="46" width="8" height="14" rx="3" fill="#fff" />
        </g>
      ) : null}
      {accessory === "flower" ? (
        <g>
          <circle cx="18" cy="18" r="4" fill="#ffb3c7" stroke={INK} strokeWidth="1.4" />
          <circle cx="18" cy="18" r="1.6" fill="#ffe08a" />
        </g>
      ) : null}
      {accessory === "crown" ? (
        <path d="M30 29 L34 14 L37 26 L40 10 L43 26 L46 14 L50 29 Z" fill="#ffe08a" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
      ) : null}
      {accessory === "bow" ? (
        <path d="M52 20 c6-8 14-6 12 2 c2 8-6 10-12 2 c-6 8-14 6-12-2 c-2-8 6-10 12-2Z" fill="#f7b4cf" stroke={INK} strokeWidth="1.4" />
      ) : null}
      {accessory === "book" ? (
        <g>
          <path d="M30 62 h20 v12 H30Z" fill="#ff8b8b" stroke={INK} strokeWidth="1.6" />
          <path d="M40 62 v12" stroke={INK} strokeWidth="1.4" />
        </g>
      ) : null}
      {accessory === "laptop" ? (
        <g>
          <rect x="24" y="64" width="32" height="16" rx="2" fill="#d7ebff" stroke={INK} strokeWidth="1.7" />
          <path d="M20 80 h40" stroke={INK} strokeWidth="2" />
        </g>
      ) : null}
    </svg>
  );
}

export function Vinyl({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <svg className={cx("vinyl", className)} width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <circle className="vinyl-disc" cx="50" cy="50" r="48" />
      <circle className="vinyl-groove" cx="50" cy="50" r="36" fill="none" strokeWidth="2" />
      <circle className="vinyl-groove" cx="50" cy="50" r="26" fill="none" strokeWidth="1.5" />
      <circle className="vinyl-label" cx="50" cy="50" r="16" />
      <circle className="vinyl-hole" cx="50" cy="50" r="3" />
    </svg>
  );
}

export function Disc({ size = 86, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 80 80" aria-hidden>
      <circle cx="40" cy="40" r="36" fill="#e7f3ff" stroke={INK} strokeWidth="2" />
      <circle cx="40" cy="40" r="28" fill="none" stroke="#f7b4cf" strokeWidth="6" />
      <circle cx="40" cy="40" r="10" fill="#f4efe6" stroke={INK} strokeWidth="1.6" />
      <circle cx="40" cy="40" r="3" fill={INK} />
    </svg>
  );
}

export function SkyPhoto() {
  return (
    <svg viewBox="0 0 140 150" className="sky-photo" aria-hidden>
      <rect width="140" height="150" fill="#8ec8f8" />
      <ellipse cx="48" cy="58" rx="26" ry="16" fill="#fff" />
      <ellipse cx="78" cy="50" rx="30" ry="18" fill="#fff" />
      <ellipse cx="70" cy="74" rx="24" ry="14" fill="#fff" />
      <ellipse cx="104" cy="78" rx="18" ry="11" fill="#fff" />
    </svg>
  );
}

export function Star({ size = 28, fill = "#fff", className }: { size?: number; fill?: string; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2.2 14.8 8.4 21.5 9.1 16.5 13.7 18 20.4 12 17 6 20.4 7.5 13.7 2.5 9.1 9.2 8.4Z" fill={fill} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function Heart({ size = 28, fill = "#ff8fb3", className }: { size?: number; fill?: string; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M12 20s-7-4.4-7-9a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4.6-7 9-7 9Z" fill={fill} stroke={INK} strokeWidth="1.5" />
    </svg>
  );
}

export function Tape({ tone = "blue", className }: { tone?: "blue" | "pink" | "yellow" | "red"; className?: string }) {
  return <span className={cx("tape", `tape-${tone}`, className)} aria-hidden />;
}

export function Polaroid({
  children,
  caption,
  tape,
  className,
}: {
  children: ReactNode;
  caption?: ReactNode;
  tape?: "blue" | "pink" | "yellow" | "red";
  className?: string;
}) {
  return (
    <figure className={cx("polaroid", className)}>
      {tape ? <Tape tone={tape} className="polaroid-tape" /> : null}
      <div className="polaroid-photo">{children}</div>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}

export function SinkSketch() {
  return (
    <svg viewBox="0 0 160 120" className="sink-sketch" aria-hidden>
      <rect width="160" height="120" fill="#f4fbff" />
      <rect x="18" y="28" width="124" height="70" rx="8" fill="#fff" stroke={INK} strokeWidth="2.4" />
      <ellipse cx="80" cy="66" rx="36" ry="18" fill="#e7f4ff" stroke={INK} strokeWidth="2" />
      <rect x="70" y="18" width="8" height="28" rx="2" fill="#d7ebff" stroke={INK} strokeWidth="2" />
      <rect x="86" y="22" width="8" height="24" rx="2" fill="#d7ebff" stroke={INK} strokeWidth="2" />
      <path d="M74 18 h16" stroke={INK} strokeWidth="2" />
      <circle cx="80" cy="66" r="3" fill={INK} />
    </svg>
  );
}

export function PlaneDoodle({ className }: { className?: string }) {
  return (
    <svg className={className} width="86" height="46" viewBox="0 0 86 46" aria-hidden>
      <path d="M4 28 78 8l-16 28-14-8L4 28Z" fill="#fff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M48 28 78 8" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Postcard({ className }: { className?: string }) {
  return (
    <svg className={className} width="92" height="64" viewBox="0 0 92 64" aria-hidden>
      <rect x="2" y="3" width="88" height="58" rx="6" fill="#fffdf6" stroke={INK} strokeWidth="2.2" />
      <path d="M38 8v48" stroke={INK} strokeWidth="1.6" />
      <path d="M10 18h20M10 28h16M10 38h18" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
      <rect x="68" y="10" width="16" height="18" rx="2" fill="#ffd6e6" stroke={INK} strokeWidth="1.6" />
      <path d="M46 36h34M46 46h24" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function TicketStub({ className }: { className?: string }) {
  return (
    <svg className={className} width="132" height="64" viewBox="0 0 132 64" aria-hidden>
      <path d="M6 8h96a10 10 0 0 0 0 20 10 10 0 0 0 0 20H6V8Z" fill="#fff6d8" stroke={INK} strokeWidth="2.2" />
      <path d="M92 16v26" stroke={INK} strokeWidth="1.8" strokeDasharray="2.5 3" />
      <text x="14" y="34" fontFamily="Nunito, sans-serif" fontSize="12" fontWeight="800" fill={INK}>BOARDING</text>
    </svg>
  );
}

export function Barcode({ className }: { className?: string }) {
  return <span className={cx("barcode", className)} aria-hidden />;
}
