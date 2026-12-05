import { useEffect, useState, type PointerEvent as ReactPointerEvent } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ProfileFace } from "./ui";
import {
  IconBars,
  IconBell,
  IconBox,
  IconCalendar,
  IconCard,
  IconClipboard,
  IconGear,
  IconHome,
  IconPlus,
  IconSpark,
  IconUsers,
} from "./icons";
import { Modals } from "./Modals";
import { SearchField } from "./ui";
import { useHousehold } from "../store";
import { clampStickerSize, PLACED_LIMIT, STICKER_SIZE } from "../stickerCatalog";
import { stickerLabel, stickerUrl } from "../stickers";
import { cx } from "../utils";

const links = [
  { to: "/", label: "home", icon: <IconHome />, end: true },
  { to: "/chores", label: "chores", icon: <IconClipboard /> },
  { to: "/roommates", label: "roommates", icon: <IconUsers /> },
  { to: "/schedule", label: "schedule", icon: <IconCalendar /> },
  { to: "/expenses", label: "expenses", icon: <IconCard /> },
  { to: "/inventory", label: "inventory", icon: <IconBox /> },
  { to: "/tracker", label: "tracker", icon: <IconBars /> },
  { to: "/wrapped", label: "wrapped", icon: <IconSpark /> },
];

export function ThemeSwitch() {
  const { theme, toggleTheme } = useHousehold();
  return (
    <button
      type="button"
      className={cx("switch", theme === "dark" && "on")}
      aria-pressed={theme === "dark"}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      onClick={toggleTheme}
    >
      <span />
    </button>
  );
}

type PendingSticker = { id: string; page: string; x: number; y: number; s: number };
type Drag =
  | { kind: "new"; id: string; x: number; y: number }
  | { kind: "pending"; id: string; x: number; y: number }
  | { kind: "move"; n: number; id: string; x: number; y: number };

export function Layout() {
  const {
    notices, notifOpen, toggleNotif, openModal, toast, theme, toggleTheme, signOut, currentUser,
    stickers, setStickers, placed, placeSticker, movePlaced, resizePlaced, removePlaced, restoreDecor,
  } = useHousehold();
  const navigate = useNavigate();
  const location = useLocation();
  const [ghost, setGhost] = useState<Drag | null>(null);
  const [removing, setRemoving] = useState(false);
  const [pending, setPending] = useState<PendingSticker | null>(null);
  const [liveSize, setLiveSize] = useState<{ n: number; s: number } | null>(null);

  useEffect(() => {
    setPending((current) => (current && current.page !== location.pathname ? null : current));
  }, [location.pathname]);

  function beginDrag(next: Drag) {
    setGhost(next);
    const move = (event: PointerEvent) => {
      setGhost((current) => (current ? { ...current, x: event.clientX, y: event.clientY } : current));
    };
    const up = (event: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      setGhost(null);
      const main = document.querySelector(".main");
      if (!main) return;
      const rect = main.getBoundingClientRect();
      const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (!inside) return;
      const x = Math.min(92, Math.max(4, ((event.clientX - rect.left) / rect.width) * 100));
      const y = Math.min(94, Math.max(4, ((event.clientY - rect.top) / rect.height) * 100));
      if (next.kind === "new") {
        if (placed.length >= PLACED_LIMIT) {
          placeSticker(next.id, location.pathname, x, y);
          return;
        }
        setPending({ id: next.id, page: location.pathname, x, y, s: STICKER_SIZE });
      } else if (next.kind === "pending") {
        setPending((current) => (current ? { ...current, x, y } : current));
      } else movePlaced(next.n, x, y);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function beginResize(event: ReactPointerEvent, start: number, onChange: (size: number) => void, onDone: (size: number) => void) {
    event.preventDefault();
    event.stopPropagation();
    const origin = event.clientX;
    let size = start;
    const move = (pointer: PointerEvent) => {
      size = clampStickerSize(start + (pointer.clientX - origin) * 2);
      onChange(size);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      onDone(size);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div className={cx("shell", theme === "dark" && "is-dark", removing && "removing")}>
      <aside className="sidebar only-desktop">
        <div className="brand">
          <span className="brand-scribble" aria-hidden />
          <span className="brand-name">roominate</span>
        </div>
        <p className="brand-tag">shared living, shared responsibilities.</p>
        <nav className="side-nav" aria-label="Primary">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => cx("nav-link", isActive && "active")}>
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>
        <section className="sticker-cabinet" aria-label="Sticker cabinet">
          <div className="cabinet-head">
            <span>stickers</span>
            <span className="cabinet-tools">
              <button type="button" className="cabinet-default" onClick={restoreDecor}>default</button>
              <button type="button" className="cabinet-add" aria-label="Add stickers" onClick={() => openModal({ type: "stickers" })}>
                <IconPlus size={14} />
              </button>
            </span>
          </div>
          <button
            type="button"
            className={cx("cabinet-remove", removing && "on")}
            aria-pressed={removing}
            onClick={() => setRemoving((on) => !on)}
          >
            {removing ? "done" : "remove"}
          </button>
          <p className="cabinet-hint">
            {removing ? "drag the corner to resize, or press ×." : pending ? "drag the corner to resize, then confirm." : "drag onto the page, then confirm."}
          </p>
          <div className="cabinet-board">
            {stickers.length === 0 ? (
              <p className="cabinet-empty">add stickers, then drag them onto a page</p>
            ) : (
              stickers.map((id) => {
                const url = stickerUrl(id);
                if (!url) return null;
                return (
                  <div className="cabinet-sticker" key={id}>
                    <img
                      src={url}
                      alt=""
                      role="button"
                      aria-label={`Drag ${stickerLabel(id)}`}
                      draggable={false}
                      onPointerDown={(event) => {
                        if (event.button !== 0) return;
                        event.preventDefault();
                        beginDrag({ kind: "new", id, x: event.clientX, y: event.clientY });
                      }}
                    />
                    <button
                      type="button"
                      className="cabinet-x"
                      aria-label={`Remove ${stickerLabel(id)}`}
                      onClick={() => setStickers(stickers.filter((sticker) => sticker !== id))}
                    >
                      ×
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
        <div className="sidebar-foot">
          <button
            type="button"
            className={cx("btn side-btn side-theme", theme === "dark" && "on")}
            aria-pressed={theme === "dark"}
            onClick={toggleTheme}
          >
            dark mode
          </button>
          <button type="button" className="btn side-btn side-signout" onClick={signOut}>
            sign out
          </button>
        </div>
      </aside>

      <div className="main">
        <div className="topbar">
          <SearchField />
          <button type="button" className="icon-btn only-mobile" onClick={() => openModal({ type: "settings" })} aria-label="Settings">
            <IconGear size={18} />
          </button>
          <button type="button" className="icon-btn bell" onClick={toggleNotif} aria-label="Notifications">
            <IconBell />
            {notices.length > 0 ? <i className="dot" /> : null}
          </button>
          <NavLink to="/roommates" className="avatar-btn" aria-label="Your profile">
            <ProfileFace size={30} value={currentUser.accessory} />
          </NavLink>
        </div>
        <Outlet />
        <div className="placed-stickers only-desktop">
          {placed.filter((sticker) => sticker.page === location.pathname).map((sticker) => {
            const url = stickerUrl(sticker.id);
            if (!url) return null;
            const size = liveSize?.n === sticker.n ? liveSize.s : sticker.s || STICKER_SIZE;
            return (
              <div
                key={sticker.n}
                className="placed-sticker"
                tabIndex={removing ? 0 : undefined}
                aria-label={removing ? `Move ${stickerLabel(sticker.id)}` : stickerLabel(sticker.id)}
                style={{ left: `${sticker.x}%`, top: `${sticker.y}%`, width: size, height: size }}
                onPointerDown={(event) => {
                  if (!removing || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
                  event.preventDefault();
                  beginDrag({ kind: "move", n: sticker.n, id: sticker.id, x: event.clientX, y: event.clientY });
                }}
              >
                <img src={url} alt={stickerLabel(sticker.id)} draggable={false} />
                <button
                  type="button"
                  className="sticker-resize"
                  aria-label={`Resize ${stickerLabel(sticker.id)}`}
                  onPointerDown={(event) => beginResize(
                    event,
                    size,
                    (next) => setLiveSize({ n: sticker.n, s: next }),
                    (next) => {
                      resizePlaced(sticker.n, next);
                      setLiveSize(null);
                    },
                  )}
                />
                <button type="button" className="cabinet-x" aria-label={`Remove ${stickerLabel(sticker.id)} from the page`} onClick={() => removePlaced(sticker.n)}>
                  ×
                </button>
              </div>
            );
          })}
          {pending && pending.page === location.pathname && stickerUrl(pending.id) ? (
            <div
              className="placed-sticker pending"
              style={{ left: `${pending.x}%`, top: `${pending.y}%`, width: pending.s, height: pending.s }}
              onPointerDown={(event) => {
                if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
                event.preventDefault();
                beginDrag({ kind: "pending", id: pending.id, x: event.clientX, y: event.clientY });
              }}
            >
              <img src={stickerUrl(pending.id)} alt="" draggable={false} />
              <button
                type="button"
                className="sticker-resize"
                aria-label="Resize sticker"
                onPointerDown={(event) => beginResize(
                  event,
                  pending.s,
                  (next) => setPending((current) => (current ? { ...current, s: next } : current)),
                  () => undefined,
                )}
              />
              <button
                type="button"
                className="sticker-confirm"
                onClick={() => {
                  placeSticker(pending.id, pending.page, pending.x, pending.y, pending.s);
                  setPending(null);
                }}
              >
                confirm
              </button>
            </div>
          ) : null}
        </div>
      </div>
      {ghost && stickerUrl(ghost.id) ? (
        <img className="sticker-ghost" src={stickerUrl(ghost.id)} alt="" style={{ left: ghost.x, top: ghost.y }} />
      ) : null}

      <nav className="tabbar only-mobile" aria-label="Mobile">
        {links.map((link) => (
          <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => cx("tab", isActive && "on")}>
            {link.icon}
            <span>{link.label}</span>
          </NavLink>
        ))}
        <button type="button" className="tab-plus" aria-label="Add" onClick={() => openModal({ type: "plus" })}><IconPlus /></button>
      </nav>

      {notifOpen ? (
        <>
          <button type="button" className="scrim" aria-label="Close notifications" onClick={toggleNotif} />
          <div className="notif" role="dialog" aria-label="Notifications">
            <strong>house updates</strong>
            {notices.length === 0 ? <p>you're all caught up.</p> : notices.map((notice, index) => (
              <button
                type="button"
                key={notice.id}
                className={cx("notice-bubble", ["blue", "pink", "yellow", "green", "purple", "peach"][index % 6])}
                onClick={() => {
                  toggleNotif();
                  navigate(notice.href);
                }}
              >
                {notice.text}
              </button>
            ))}
          </div>
        </>
      ) : null}

      {toast ? <div className="toast" role="status">{toast}</div> : null}
      <Modals />
    </div>
  );
}
