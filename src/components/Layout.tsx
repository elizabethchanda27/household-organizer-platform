import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Bunny, Star } from "./illustrations";
import {
  IconBars,
  IconBell,
  IconBox,
  IconCalendar,
  IconCard,
  IconClipboard,
  IconHome,
  IconPlus,
  IconSpark,
  IconUsers,
} from "./icons";
import { Modals } from "./Modals";
import { SearchField } from "./ui";
import { useHousehold } from "../store";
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

export function Layout() {
  const { notices, notifOpen, toggleNotif, openModal, toast, theme, signOut } = useHousehold();
  const navigate = useNavigate();

  return (
    <div className={cx("shell", theme === "dark" && "is-dark")}>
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
        <div className="sidebar-foot">
          <div className="theme-row">
            <span>dark mode</span>
            <ThemeSwitch />
          </div>
          <button
            type="button"
            className="nav-link sign-out"
            onClick={signOut}
          >
            sign out
          </button>
          <div className="mascot">
            <Star className="mascot-star" size={22} fill="#ffe08a" />
            <Bunny pose="sit" size={118} shirt="#ff5d6c" />
          </div>
        </div>
      </aside>

      <div className="main">
        <div className="topbar only-desktop">
          <SearchField />
          <button type="button" className="icon-btn bell" onClick={toggleNotif} aria-label="Notifications">
            <IconBell />
            {notices.length > 0 ? <i className="dot" /> : null}
          </button>
          <NavLink to="/roommates" className="avatar-btn" aria-label="Your profile">
            <Bunny size={34} />
          </NavLink>
        </div>
        <Outlet />
      </div>

      <nav className="tabbar only-mobile" aria-label="Mobile">
        <NavLink to="/" end className={({ isActive }) => cx("tab", isActive && "on")} aria-label="Home"><IconHome /></NavLink>
        <NavLink to="/chores" className={({ isActive }) => cx("tab", isActive && "on")} aria-label="Chores"><IconClipboard /></NavLink>
        <button type="button" className="tab-plus" aria-label="Add" onClick={() => openModal({ type: "plus" })}><IconPlus /></button>
        <NavLink to="/tracker" className={({ isActive }) => cx("tab", isActive && "on")} aria-label="Tracker"><IconBars /></NavLink>
        <NavLink to="/roommates" className={({ isActive }) => cx("tab", isActive && "on")} aria-label="Roommates"><IconUsers /></NavLink>
      </nav>

      {notifOpen ? (
        <>
          <button type="button" className="scrim" aria-label="Close notifications" onClick={toggleNotif} />
          <div className="notif" role="dialog" aria-label="Notifications">
            <strong>house updates</strong>
            {notices.length === 0 ? <p>you're all caught up.</p> : notices.map((notice) => (
              <button
                type="button"
                key={notice.id}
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
