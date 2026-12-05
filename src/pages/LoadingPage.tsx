import { useEffect, type CSSProperties } from "react";

type Dot = { x: number; y: number };

function circleDots(count: number, radius: number): Dot[] {
  return Array.from({ length: count }, (_, index) => {
    const turn = -Math.PI / 2 + (index / count) * Math.PI * 2;
    return { x: 50 + Math.cos(turn) * radius, y: 50 + Math.sin(turn) * radius };
  });
}

function roundedSquareDots(count: number, size: number, radius: number): Dot[] {
  const left = 50 - size / 2;
  const top = 50 - size / 2;
  const right = 50 + size / 2;
  const bottom = 50 + size / 2;
  const straight = size - radius * 2;
  const arc = (Math.PI / 2) * radius;
  const perimeter = straight * 4 + arc * 4;
  const edge = (t: number, a: number, b: number) => a + (b - a) * t;
  return Array.from({ length: count }, (_, index) => {
    let distance = (index / count) * perimeter;
    const sides: { length: number; at: (t: number) => Dot }[] = [
      { length: straight, at: (t) => ({ x: edge(t, left + radius, right - radius), y: top }) },
      { length: arc, at: (t) => ({ x: right - radius + Math.cos(-Math.PI / 2 + t * Math.PI / 2) * radius, y: top + radius + Math.sin(-Math.PI / 2 + t * Math.PI / 2) * radius }) },
      { length: straight, at: (t) => ({ x: right, y: edge(t, top + radius, bottom - radius) }) },
      { length: arc, at: (t) => ({ x: right - radius + Math.cos(t * Math.PI / 2) * radius, y: bottom - radius + Math.sin(t * Math.PI / 2) * radius }) },
      { length: straight, at: (t) => ({ x: edge(t, right - radius, left + radius), y: bottom }) },
      { length: arc, at: (t) => ({ x: left + radius + Math.cos(Math.PI / 2 + t * Math.PI / 2) * radius, y: bottom - radius + Math.sin(Math.PI / 2 + t * Math.PI / 2) * radius }) },
      { length: straight, at: (t) => ({ x: left, y: edge(t, bottom - radius, top + radius) }) },
      { length: arc, at: (t) => ({ x: left + radius + Math.cos(Math.PI + t * Math.PI / 2) * radius, y: top + radius + Math.sin(Math.PI + t * Math.PI / 2) * radius }) },
    ];
    for (const side of sides) {
      if (distance <= side.length) return side.at(side.length === 0 ? 0 : distance / side.length);
      distance -= side.length;
    }
    return { x: left + radius, y: top };
  });
}

function diamondDots(count: number, radius: number): Dot[] {
  const corners = [
    { x: 50, y: 50 - radius },
    { x: 50 + radius, y: 50 },
    { x: 50, y: 50 + radius },
    { x: 50 - radius, y: 50 },
  ];
  const perSide = Math.floor(count / 4);
  return corners.flatMap((start, side) => {
    const end = corners[(side + 1) % corners.length];
    return Array.from({ length: perSide }, (_, index) => {
      const t = index / perSide;
      return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
    });
  });
}

function along(start: Dot, end: Dot, count: number): Dot[] {
  return Array.from({ length: count }, (_, index) => {
    const t = index / count;
    return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
  });
}

function starDots(): Dot[] {
  const verts = Array.from({ length: 10 }, (_, index) => {
    const turn = -Math.PI / 2 + (index / 10) * Math.PI * 2;
    const radius = index % 2 === 0 ? 42 : 17;
    return { x: 50 + Math.cos(turn) * radius, y: 50 + Math.sin(turn) * radius };
  });
  return verts.flatMap((start, index) => along(start, verts[(index + 1) % verts.length]!, 4));
}

function cornerCircleDots(toward: 1 | -1 = 1): Dot[] {
  const rings = [
    { radius: 48, count: 22, ox: 0, oy: 0 },
    { radius: 34, count: 16, ox: 6, oy: 6 },
    { radius: 21, count: 12, ox: 11, oy: 11 },
    { radius: 10, count: 7, ox: 15, oy: 15 },
  ];
  return rings.flatMap((ring) =>
    Array.from({ length: ring.count }, (_, index) => {
      const turn = (index / ring.count) * Math.PI * 2 - Math.PI / 4;
      return {
        x: 58 + toward * ring.ox + Math.cos(turn) * ring.radius,
        y: 58 + toward * ring.oy + Math.sin(turn) * ring.radius,
      };
    }),
  );
}

function cloudDots(): Dot[] {
  const humps = [
    { x: 8, y: 50 },
    { x: 24, y: 32 },
    { x: 40, y: 46 },
    { x: 56, y: 20 },
    { x: 76, y: 12 },
    { x: 94, y: 22 },
    { x: 108, y: 40 },
    { x: 122, y: 30 },
    { x: 136, y: 48 },
  ];
  const top = humps.flatMap((point, index) => (index === humps.length - 1 ? [] : along(point, humps[index + 1], 3)));
  return [
    ...top,
    ...along({ x: 136, y: 48 }, { x: 136, y: 62 }, 2),
    ...along({ x: 8, y: 62 }, { x: 136, y: 62 }, 16),
    ...along({ x: 8, y: 62 }, { x: 8, y: 50 }, 2),
  ];
}

function ribbonDots(): Dot[] {
  const top = 24;
  const bottom = 48;
  return [
    ...along({ x: 10, y: 36 }, { x: 26, y: top }, 3),
    ...along({ x: 26, y: top }, { x: 118, y: top }, 12),
    ...along({ x: 118, y: top }, { x: 134, y: 36 }, 3),
    ...along({ x: 134, y: 36 }, { x: 118, y: bottom }, 3),
    ...along({ x: 118, y: bottom }, { x: 26, y: bottom }, 12),
    ...along({ x: 26, y: bottom }, { x: 10, y: 36 }, 3),
  ];
}

function dropletDots(): Dot[] {
  const tip = { x: 36, y: 6 };
  const left = { x: 16, y: 40 };
  const right = { x: 56, y: 40 };
  const belly = Array.from({ length: 12 }, (_, index) => {
    const turn = Math.PI * 0.15 + (index / 11) * Math.PI * 0.7;
    return { x: 36 + Math.cos(turn) * 20, y: 46 + Math.sin(turn) * 22 };
  });
  return [
    ...along(tip, left, 5),
    ...belly,
    ...along(right, tip, 5),
  ];
}

function layeredCircles(radii: number[]): Dot[] {
  return radii.flatMap((radius) => circleDots(radius > 16 ? 14 : 8, radius));
}

function layeredSquares(): Dot[] {
  return [74, 50, 28].flatMap((size) => roundedSquareDots(size > 40 ? 18 : 12, size, Math.max(8, size * 0.22)));
}

function layeredDiamonds(radii: number[]): Dot[] {
  return radii.flatMap((radius) => diamondDots(radius > 18 ? 16 : 8, radius));
}

function houseDots(): Dot[] {
  const roofLeft = { x: 16, y: 48 };
  const roofPeak = { x: 50, y: 14 };
  const roofRight = { x: 84, y: 48 };
  const wallRight = { x: 84, y: 96 };
  const wallLeft = { x: 16, y: 96 };
  const window = [
    { x: 62, y: 58 },
    { x: 76, y: 58 },
    { x: 76, y: 72 },
    { x: 62, y: 72 },
  ];
  return [
    ...along(roofLeft, roofPeak, 5),
    ...along(roofPeak, roofRight, 5),
    ...along(roofRight, wallRight, 6),
    ...along(wallRight, wallLeft, 8),
    ...along(wallLeft, roofLeft, 6),
    ...along({ x: 40, y: 68 }, { x: 56, y: 68 }, 3),
    ...along({ x: 56, y: 68 }, { x: 56, y: 96 }, 4),
    ...along({ x: 56, y: 96 }, { x: 40, y: 96 }, 3),
    ...along({ x: 40, y: 96 }, { x: 40, y: 68 }, 4),
    ...along(window[0], window[1], 3),
    ...along(window[1], window[2], 3),
    ...along(window[2], window[3], 3),
    ...along(window[3], window[0], 3),
  ];
}

function receiptDots(): Dot[] {
  const left = 16;
  const right = 56;
  const torn = [
    { x: right, y: 118 },
    { x: 48, y: 128 },
    { x: 40, y: 118 },
    { x: 32, y: 128 },
    { x: 24, y: 118 },
    { x: left, y: 128 },
  ];
  return [
    ...along({ x: left, y: 8 }, { x: right, y: 8 }, 6),
    ...along({ x: right, y: 8 }, torn[0], 12),
    ...torn.flatMap((point, index) => (index === 0 ? [] : along(torn[index - 1], point, 2))),
    ...along(torn[torn.length - 1], { x: left, y: 8 }, 12),
    ...[32, 48, 64, 80, 96].flatMap((y) => along({ x: 24, y }, { x: 48, y }, 4)),
  ];
}

function keyDots(): Dot[] {
  const ring = (radius: number, count: number) =>
    Array.from({ length: count }, (_, index) => {
      const turn = (index / count) * Math.PI * 2 - Math.PI / 2;
      return { x: 36 + Math.cos(turn) * radius, y: 28 + Math.sin(turn) * radius };
    });
  return [
    ...ring(16, 14),
    ...ring(7, 7),
    ...along({ x: 36, y: 44 }, { x: 36, y: 104 }, 8),
    ...along({ x: 36, y: 84 }, { x: 52, y: 84 }, 3),
    ...along({ x: 36, y: 104 }, { x: 54, y: 104 }, 3),
  ];
}

function plantDots(): Dot[] {
  const leaf = (cx: number, cy: number, rx: number, ry: number, count: number) =>
    Array.from({ length: count }, (_, index) => {
      const turn = (index / count) * Math.PI * 2;
      return { x: cx + Math.cos(turn) * rx, y: cy + Math.sin(turn) * ry };
    });
  return [
    ...leaf(28, 36, 14, 20, 10),
    ...leaf(62, 32, 16, 18, 10),
    ...leaf(46, 18, 12, 14, 8),
    ...along({ x: 46, y: 40 }, { x: 46, y: 72 }, 4),
    ...along({ x: 24, y: 72 }, { x: 68, y: 72 }, 5),
    ...along({ x: 68, y: 72 }, { x: 60, y: 108 }, 5),
    ...along({ x: 60, y: 108 }, { x: 32, y: 108 }, 4),
    ...along({ x: 32, y: 108 }, { x: 24, y: 72 }, 5),
  ];
}

function mugDots(): Dot[] {
  return [
    ...along({ x: 18, y: 28 }, { x: 62, y: 28 }, 6),
    ...along({ x: 62, y: 28 }, { x: 62, y: 78 }, 6),
    ...along({ x: 62, y: 78 }, { x: 18, y: 78 }, 6),
    ...along({ x: 18, y: 78 }, { x: 18, y: 28 }, 6),
    ...along({ x: 62, y: 40 }, { x: 82, y: 40 }, 3),
    ...along({ x: 82, y: 40 }, { x: 82, y: 64 }, 4),
    ...along({ x: 82, y: 64 }, { x: 62, y: 64 }, 3),
  ];
}

function bottleDots(): Dot[] {
  const body = [
    { x: 22, y: 52 },
    { x: 58, y: 52 },
    { x: 58, y: 108 },
    { x: 22, y: 108 },
  ];
  return [
    ...along(body[0], body[1], 5),
    ...along(body[1], body[2], 7),
    ...along(body[2], body[3], 5),
    ...along(body[3], body[0], 7),
    ...along({ x: 32, y: 52 }, { x: 32, y: 36 }, 3),
    ...along({ x: 48, y: 36 }, { x: 48, y: 52 }, 3),
    ...along({ x: 32, y: 36 }, { x: 78, y: 24 }, 5),
    ...along({ x: 48, y: 42 }, { x: 66, y: 50 }, 3),
    { x: 86, y: 16 },
    { x: 94, y: 22 },
    { x: 88, y: 30 },
  ];
}

function triangleDots(radius: number): Dot[] {
  const corners = [
    { x: 50, y: 50 - radius },
    { x: 50 + radius, y: 50 + radius * 0.75 },
    { x: 50 - radius, y: 50 + radius * 0.75 },
  ];
  const perSide = Math.max(4, Math.round(radius / 5));
  return corners.flatMap((start, side) => {
    const end = corners[(side + 1) % corners.length];
    return Array.from({ length: perSide }, (_, index) => {
      const t = index / perSide;
      return { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
    });
  });
}

function waveDots(count: number): Dot[] {
  return Array.from({ length: count }, (_, index) => {
    const t = index / (count - 1);
    return { x: 8 + t * 144, y: 28 + Math.sin(t * Math.PI * 2) * 16 };
  });
}

function DottedShape({
  className,
  color,
  dots,
  viewBox = "0 0 100 100",
  phase = 0,
  radius = 2.5,
}: {
  className: string;
  color: string;
  dots: Dot[];
  viewBox?: string;
  phase?: number;
  radius?: number;
}) {
  const style = { "--step": `${(2.05 / dots.length).toFixed(3)}s`, "--phase": `${phase}s` } as CSSProperties;
  return (
    <svg className={`login-dots ${className}`} viewBox={viewBox} aria-hidden style={style}>
      {dots.map((dot, index) => (
        <circle key={index} cx={dot.x} cy={dot.y} r={radius} fill={color} style={{ ["--i" as string]: index }} />
      ))}
    </svg>
  );
}

export function LoadingPage({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = window.setTimeout(onDone, reduced ? 700 : 4200);
    return () => window.clearTimeout(wait);
  }, [onDone]);

  return (
    <main className="login-stage">
      <DottedShape className="dots-half-circle" color="#e23b45" dots={cornerCircleDots()} viewBox="0 0 130 130" phase={0} radius={2.2} />
      <DottedShape className="dots-corner-blue" color="#3b7fd4" dots={cornerCircleDots(-1)} viewBox="0 0 130 130" phase={0.7} radius={2.2} />
      <DottedShape className="dots-star" color="#e56b9a" dots={starDots()} phase={0.9} radius={2.4} />
      <DottedShape className="dots-extra dots-cloud-a" color="#e2b423" dots={cloudDots()} viewBox="0 0 146 74" phase={0.3} radius={2.3} />
      <DottedShape className="dots-extra dots-cloud-b" color="#3c9a62" dots={cloudDots()} viewBox="0 0 146 74" phase={1.1} radius={2.3} />
      <DottedShape className="dots-extra dots-cloud-c" color="#3b7fd4" dots={cloudDots()} viewBox="0 0 146 74" phase={1.5} radius={2.3} />
      <DottedShape className="dots-extra dots-ribbon" color="#e23b45" dots={ribbonDots()} viewBox="0 0 144 72" phase={0.85} radius={2.2} />
      <DottedShape className="dots-extra dots-drop-a" color="#e23b45" dots={dropletDots()} viewBox="0 0 72 78" phase={0.45} radius={2.3} />
      <DottedShape className="dots-extra dots-drop-b" color="#3b7fd4" dots={dropletDots()} viewBox="0 0 72 78" phase={1.25} radius={2.3} />
      <DottedShape className="dots-extra dots-pip-a" color="#e2b423" dots={layeredCircles([34, 22, 11])} phase={0.2} radius={2.4} />
      <DottedShape className="dots-extra dots-oval-a" color="#3b7fd4" dots={houseDots()} viewBox="0 0 100 110" phase={0.55} radius={2.4} />
      <DottedShape className="dots-extra dots-pip-b" color="#3c9a62" dots={layeredDiamonds([34, 22, 11])} phase={1.1} radius={2.5} />
      <DottedShape className="dots-square" color="#3c9a62" dots={layeredSquares()} phase={0.35} radius={2.15} />
      <DottedShape className="dots-extra dots-ring-a" color="#e2b423" dots={receiptDots()} viewBox="0 0 72 140" phase={0.8} radius={2.2} />
      <DottedShape className="dots-extra dots-pip-c" color="#e23b45" dots={layeredDiamonds([32, 20, 10])} phase={1.4} radius={2.4} />
      <DottedShape className="dots-extra dots-wave" color="#3c9a62" dots={waveDots(16)} viewBox="0 0 160 56" phase={0.15} />
      <DottedShape className="dots-extra dots-pip-d" color="#3c9a62" dots={bottleDots()} viewBox="0 0 100 120" phase={0.95} radius={2.5} />
      <DottedShape className="dots-extra dots-ring-b" color="#e23b45" dots={keyDots()} viewBox="0 0 70 118" phase={1.6} radius={2.3} />
      <DottedShape className="dots-extra dots-ring-c" color="#3c9a62" dots={layeredCircles([32, 20, 10])} phase={0.5} radius={2.3} />
      <DottedShape className="dots-extra dots-oval-b" color="#3b7fd4" dots={mugDots()} viewBox="0 0 96 92" phase={0.4} radius={2.3} />
      <DottedShape className="dots-diamond" color="#e2b423" dots={layeredDiamonds([36, 24, 13])} phase={1.05} radius={2.2} />
      <DottedShape className="dots-extra dots-pip-e" color="#3b7fd4" dots={layeredCircles([30, 18, 8])} phase={0.65} radius={2.6} />
      <DottedShape className="dots-half-diamond" color="#e2b423" dots={[36, 24, 13].flatMap(triangleDots)} viewBox="0 0 100 100" phase={1.25} radius={2.2} />
      <DottedShape className="dots-extra dots-oval-c" color="#3c9a62" dots={plantDots()} viewBox="0 0 90 118" phase={1.5} radius={2.3} />
      <svg className="login-scribble scribble-red" viewBox="0 0 220 160" aria-hidden>
        <path d="M18 92 C 36 28, 78 18, 96 70 S 132 138, 168 74 S 198 22, 204 88" />
        <path d="M40 48 C 58 36, 74 52, 62 70 S 34 78, 48 58" />
        <path d="M146 36 c 10 -16, 28 -8, 22 8 s -24 14, -16 0" />
      </svg>
      <svg className="login-scribble scribble-blue" viewBox="0 0 220 160" aria-hidden>
        <path d="M16 70 C 48 18, 92 24, 108 78 S 150 140, 196 64" />
        <path d="M70 40 c 14 -18, 34 -6, 24 12 s -30 16, -20 -2" />
        <path d="M150 108 c 12 16, 32 10, 28 -8" />
      </svg>
      <svg className="login-scribble scribble-green" viewBox="0 0 200 150" aria-hidden>
        <path d="M24 40 C 48 88, 70 96, 96 52 S 140 8, 176 70" />
        <path d="M48 96 c -8 18, 16 28, 24 10" />
        <path d="M130 112 c 16 8, 28 -10, 14 -18" />
      </svg>
      <svg className="login-scribble scribble-yellow" viewBox="0 0 170 170" aria-hidden>
        <path d="M30 108 C 16 46, 86 14, 122 50 C 160 88, 136 150, 74 138 C 26 128, 30 68, 86 60 C 128 54, 132 108, 84 112 C 56 114, 58 82, 88 80" />
        <path d="M136 26 C 150 14, 166 34, 148 46" />
        <path d="M34 150 C 20 162, 12 142, 32 132" />
      </svg>

      <div className="login-desk">
        <section className="login-copy">
          <h1>roominate</h1>
          <p className="login-line">keep the house on the same page.</p>
        </section>

        <section className="login-card" aria-label="loading">
          <h2>loading</h2>
          <div className="login-bar"><span /></div>
        </section>
      </div>
    </main>
  );
}
