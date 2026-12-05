import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IconArrow, IconCheck, IconSearch } from "./icons";
import { asAccessory, profileIconUrl } from "../profileIcons";
import { Bunny } from "./illustrations";
import { useHousehold } from "../store";
import type { ColorName, Roommate, Slice } from "../types";
import { cx, weekProgress } from "../utils";

export function ScrollBox({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [canScroll, setCanScroll] = useState(false);
  const [scrolling, setScrolling] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let timer = 0;
    const update = () => {
      const previous = el.style.overflowY;
      el.style.overflowY = "hidden";
      const needs = el.scrollHeight > el.clientHeight + 1;
      el.style.overflowY = previous;
      setCanScroll((current) => (current === needs ? current : needs));
    };
    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setScrolling(false), 700);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of Array.from(el.children)) observer.observe(child);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div ref={ref} className={cx("scroll-box", canScroll && "can-scroll", scrolling && "is-scrolling", className)}>
      {children}
    </div>
  );
}

export function RoommateCard({
  roommate,
  href,
  onClick,
  selected,
  stat,
  extra,
  accessory,
  disabled,
  badge,
}: {
  roommate: Roommate;
  href?: string;
  onClick?: () => void;
  selected?: boolean;
  stat?: ReactNode;
  extra?: ReactNode;
  accessory?: string;
  disabled?: boolean;
  badge?: { away: boolean; label: string };
}) {
  const body = (
    <>
      <span className="bunny-wrap">
        <ProfileFace size={68} value={profileIconUrl(roommate.accessory) ? roommate.accessory : accessory ?? roommate.accessory} />
        {badge ? (
          <span className={cx("presence", badge.away && "away")} title={badge.label}>
            {badge.away ? "away" : "home"}
          </span>
        ) : null}
      </span>
      <strong>{roommate.isYou ? `${roommate.name} (you)` : roommate.name}</strong>
      <span>{stat ?? `${roommate.points} pts`}</span>
      {extra}
    </>
  );
  const className = cx("room-polaroid", roommate.color, selected && "on");
  if (href) return <Link to={href} className={className}>{body}</Link>;
  if (onClick) return <button type="button" className={className} onClick={onClick} disabled={disabled}>{body}</button>;
  return <article className={className}>{body}</article>;
}

export function Check({
  checked,
  onClick,
  label,
}: {
  checked: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button type="button" className={cx("check", checked && "on")} role="checkbox" aria-checked={checked} aria-label={label} onClick={onClick}>
      {checked ? <IconCheck size={14} /> : null}
    </button>
  );
}

export function Dots({ value }: { value: number }) {
  return (
    <span className="dots" aria-label={`difficulty ${value} of 3`}>
      {[1, 2, 3].map((dot) => (
        <i key={dot} className={dot <= value ? "on" : ""} />
      ))}
    </span>
  );
}

export function Pill({ children, tone = "blue" }: { children: ReactNode; tone?: ColorName | "ink" }) {
  return <span className={cx("pill", tone)}>{children}</span>;
}

export function PersonPill({ id }: { id: string }) {
  const { roommates } = useHousehold();
  if (id === "collaborative") return <Pill tone="purple">collaborative</Pill>;
  const roommate = roommates.find((item) => item.id === id);
  if (!roommate) return <Pill>{id}</Pill>;
  return <Pill tone={roommate.color}>{roommate.isYou ? `${roommate.name} (you)` : roommate.name}</Pill>;
}

export function MiniBunny({ id, crown = false }: { id: string; crown?: boolean }) {
  const { roommates } = useHousehold();
  if (id === "collaborative") {
    return (
      <span className="mini-avatar purple">
        <Bunny size={30} />
      </span>
    );
  }
  const roommate = roommates.find((item) => item.id === id);
  const saved = profileIconUrl(roommate?.accessory);
  return (
    <span className={cx("mini-avatar", roommate?.color ?? "blue")}>
      {saved ? <ProfileFace size={28} value={roommate?.accessory} /> : <Bunny size={32} accessory={crown ? "crown" : asAccessory(roommate?.accessory)} />}
    </span>
  );
}

export function ProfileFace({ value, size, className }: { value?: string; size: number; className?: string }) {
  const url = profileIconUrl(value);
  if (url) return <img className={cx("profile-face", className)} src={url} alt="" width={size} height={size} />;
  return <Bunny className={className} size={size} accessory={asAccessory(value)} />;
}

export function ProgressMeter({ compact = false }: { compact?: boolean }) {
  const { chores } = useHousehold();
  const { done, total, pct } = weekProgress(chores);
  return (
    <div className={cx("progress-meter", compact && "compact")}>
      <div className="progress-copy">
        <strong>{done} / {total}</strong> chores completed
      </div>
      <div className="bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="household progress">
        <span style={{ width: `${pct}%` }} />
      </div>
      <b className="pct">{pct}%</b>
    </div>
  );
}

export function Donut({
  value,
  size = 148,
  thickness = 16,
  color = "#7eb6ea",
  track = "#f3d5e0",
  label,
  sub,
}: {
  value: number;
  size?: number;
  thickness?: number;
  color?: string;
  track?: string;
  label?: ReactNode;
  sub?: ReactNode;
}) {
  const radius = (size - thickness) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = Math.max(0, Math.min(100, value)) / 100 * circ;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={track} strokeWidth={thickness} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeDasharray={`${dash} ${circ - dash}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {(label || sub) && (
        <div className="donut-label">
          {label ? <strong>{label}</strong> : null}
          {sub ? <span>{sub}</span> : null}
        </div>
      )}
    </div>
  );
}

export function Pie({ slices, size = 150 }: { slices: Slice[]; size?: number }) {
  const gradient = useMemo(() => {
    let cursor = 0;
    const stops = slices.map((slice) => {
      const start = cursor;
      cursor += slice.pct;
      return `${slice.color} ${start}% ${cursor}%`;
    });
    return `conic-gradient(${stops.join(",")})`;
  }, [slices]);
  return <div className="pie" style={{ width: size, height: size, background: gradient }} role="img" aria-label="pie chart" />;
}

export function Bars({ slices }: { slices: Slice[] }) {
  return (
    <div className="bars">
      {slices.map((slice) => (
        <div className="bar-row" key={slice.label}>
          <span>{slice.label}</span>
          <div className="bar thin">
            <span style={{ width: `${slice.pct}%`, background: slice.color }} />
          </div>
          <b>{slice.pct}%</b>
        </div>
      ))}
    </div>
  );
}

export function Legend({ slices }: { slices: Slice[] }) {
  return (
    <ul className="legend">
      {slices.map((slice) => (
        <li key={slice.label}>
          <i style={{ background: slice.color }} />
          <span>{slice.label}</span>
          {slice.count != null ? <b>{slice.count}</b> : <b>{slice.pct}%</b>}
        </li>
      ))}
    </ul>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.classList.remove("modal-open");
    };
  }, [onClose]);

  return (
    <div className="modal-back" onClick={onClose} role="presentation">
      <div className={cx("modal", wide && "wide")} role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <header>
          <h3>{title}</h3>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">×</button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Back({ to, label = "back" }: { to: string; label?: string }) {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="back"
      onClick={() => {
        const idx = window.history.state?.idx;
        if (typeof idx === "number" && idx > 0) navigate(-1);
        else navigate(to);
      }}
    >
      ← {label}
    </button>
  );
}

export function SearchField() {
  const { chores, roommates, inventory } = useHousehold();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return [];
    return [
      ...chores.filter((chore) => chore.name.includes(needle)).map((chore) => ({ label: chore.name, kind: "chore", href: `/chores/${chore.id}` })),
      ...roommates.filter((roommate) => roommate.name.includes(needle)).map((roommate) => ({ label: roommate.name, kind: "roommate", href: "/roommates" })),
      ...inventory.filter((item) => item.name.includes(needle)).map((item) => ({ label: item.name, kind: "supply", href: "/inventory" })),
    ].slice(0, 7);
  }, [query, chores, roommates, inventory]);

  return (
    <div className="search">
      <IconSearch size={16} />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="search chores, roommates, or supplies..."
        aria-label="Search chores, roommates, or supplies"
      />
      {results.length > 0 ? (
        <div className="search-pop" role="listbox">
          {results.map((result) => (
            <button
              type="button"
              key={`${result.kind}-${result.label}`}
              onClick={() => {
                navigate(result.href);
                setQuery("");
              }}
            >
              <small>{result.kind}</small>
              {result.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function RemindButton({
  kind,
  choreName,
}: {
  kind: "calendar" | "todo";
  choreName: string;
}) {
  const { integrations, showToast, openModal } = useHousehold();
  const navigate = useNavigate();
  const ready = integrations.autoTodo || integrations.todoist || integrations.notion;

  return (
    <button
      type="button"
      className="btn block"
      onClick={() => {
        if (kind === "calendar") {
          openModal({ type: "calendar" });
          return;
        }
        if (!ready) {
          showToast("connect a to-do app first");
          navigate("/schedule/integrations");
          return;
        }
        showToast(`added “${choreName}” to your to-do list`);
      }}
    >
      {kind === "calendar" ? "add to calendar" : "add to to-do"}
      <IconArrow size={16} />
    </button>
  );
}
