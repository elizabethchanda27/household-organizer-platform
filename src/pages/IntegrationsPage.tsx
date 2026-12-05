import { Back } from "../components/ui";
import { Star } from "../components/illustrations";
import { useHousehold } from "../store";
import type { Integrations } from "../types";
import { downloadCalendar } from "../calendar";
import { cx } from "../utils";

const apps: { key: keyof Integrations; name: string; mark: string }[] = [
  { key: "google", name: "Google Calendar", mark: "G" },
  { key: "apple", name: "Apple Calendar", mark: "" },
  { key: "todoist", name: "Todoist", mark: "T" },
  { key: "notion", name: "Notion", mark: "N" },
];

export function IntegrationsPage() {
  const household = useHousehold();
  const { integrations, toggleIntegration, showToast } = household;

  function download() {
    const count = downloadCalendar(household);
    showToast(`downloaded roominate.ics with ${count} event${count === 1 ? "" : "s"}`);
  }

  return (
    <div className="integrations-page">
      <Back to="/schedule" label="back to schedule" />
      <header className="page-head">
        <div>
          <h1 className="display small">reminders & integrations</h1>
          <p className="script">sync your chores with your favorite tools.</p>
        </div>
        <Star size={28} />
      </header>
      <article className="card">
        <h2 className="card-title">export to your calendar</h2>
        <p>download your open chores (due at the end of this cycle) and your unpaid bills as a calendar file.</p>
        <p className="quiet">google calendar: settings → import & export → import. apple calendar or outlook: open the file.</p>
        <button type="button" className="btn btn-dark" onClick={download}>download calendar file (.ics)</button>
      </article>
      <article className="card toggle-card">
        <div>
          <h2>add to calendar</h2>
          <p>automatically add assigned chores to your calendar.</p>
        </div>
        <button type="button" className={cx("switch", integrations.autoCalendar && "on")} aria-pressed={integrations.autoCalendar} aria-label="Add to calendar" onClick={() => toggleIntegration("autoCalendar")}>
          <span />
        </button>
      </article>
      <article className="card toggle-card">
        <div>
          <h2>sync to to-do list</h2>
          <p>add chores to your preferred to-do app.</p>
        </div>
        <button type="button" className={cx("switch", integrations.autoTodo && "on")} aria-pressed={integrations.autoTodo} aria-label="Sync to to-do list" onClick={() => toggleIntegration("autoTodo")}>
          <span />
        </button>
      </article>
      <article className="card">
        <h2 className="card-title">connect an app</h2>
        {apps.map((app) => {
          const connected = Boolean(integrations[app.key]);
          return (
            <div className="app-row" key={app.key}>
              <span className={cx("app-mark", app.key)}>{app.mark || "⌘"}</span>
              <strong>{app.name}</strong>
              <button type="button" className={cx("btn tiny", connected && "btn-green")} onClick={() => toggleIntegration(app.key)}>
                {connected ? "connected" : "connect"}
              </button>
            </div>
          );
        })}
      </article>
    </div>
  );
}
