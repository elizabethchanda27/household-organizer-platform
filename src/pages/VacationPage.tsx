import { Back, ProfileFace } from "../components/ui";
import { Decor } from "../components/Decor";
import { PlaneDoodle, Star, TicketStub } from "../components/illustrations";
import { useHousehold } from "../store";
import type { VacationPreference } from "../types";
import { cx, prettyRange } from "../utils";

const preferences: { id: VacationPreference; label: string }[] = [
  { id: "auto", label: "auto-redistribute to roommates" },
  { id: "pause", label: "pause my chores for this week" },
  { id: "specific", label: "choose specific roommates" },
];

export function VacationPage() {
  const { currentUserId, currentUser, vacations, setVacation, saveVacation, roommates } = useHousehold();
  const trip = vacations[currentUserId];
  const copy = {
    auto: "when you save, your open chores this cycle go to the available roommates with the lightest load.",
    pause: "your chores stay paused while you're away, and the next rotation skips you.",
    specific: "when you save, your open chores this cycle are split between the roommates you pick.",
  }[trip?.preference ?? "auto"];

  if (!trip) return null;

  function toggleCover(id: string) {
    const coverIds = trip.coverIds.includes(id) ? trip.coverIds.filter((item) => item !== id) : [...trip.coverIds, id];
    setVacation(currentUserId, { coverIds });
  }

  return (
    <div className="vacation-page">
      <Back to="/schedule" />
      <header className="page-head">
        <div>
          <h1 className="display small">vacation mode.</h1>
          <p className="script">mark yourself unavailable and redistribute chores temporarily.</p>
        </div>
        <PlaneDoodle />
      </header>

      <article className="card vac-card">
        <div className="vac-top">
          <ProfileFace size={72} value={currentUser.accessory} />
          <div>
            <h2>vacation mode</h2>
            <p className="quiet">{trip.enabled ? "on" : "off"} · {currentUser.name}</p>
          </div>
          <button
            type="button"
            className={cx("switch", trip.enabled && "on")}
            aria-pressed={trip.enabled}
            aria-label="Vacation mode"
            onClick={() => setVacation(currentUserId, { enabled: !trip.enabled })}
          >
            <span />
          </button>
        </div>
        <div className="date-row">
          <label className="field">
            <span>unavailable from</span>
            <input type="date" value={trip.from} onChange={(event) => setVacation(currentUserId, { from: event.target.value })} />
          </label>
          <label className="field">
            <span>to</span>
            <input type="date" value={trip.to} onChange={(event) => setVacation(currentUserId, { to: event.target.value })} />
          </label>
        </div>
        <p className="quiet">away dates {prettyRange(trip.from, trip.to)}</p>
        <label className="field">
          <span>note (optional)</span>
          <input value={trip.note} placeholder="away for a conference!" onChange={(event) => setVacation(currentUserId, { note: event.target.value })} />
        </label>
        <fieldset className="prefs">
          <legend>redistribution preference</legend>
          {preferences.map((preference) => (
            <label key={preference.id} className={cx("choice", trip.preference === preference.id && "on")}>
              <input
                type="radio"
                name="pref"
                checked={trip.preference === preference.id}
                onChange={() => setVacation(currentUserId, { preference: preference.id })}
              />
              {preference.label}
            </label>
          ))}
        </fieldset>
        {trip.preference === "specific" ? (
          <div className="cover-picks">
            {roommates.filter((roommate) => roommate.id !== currentUserId).map((roommate) => (
              <label key={roommate.id} className={cx("chip", trip.coverIds.includes(roommate.id) && "on")}>
                <input type="checkbox" checked={trip.coverIds.includes(roommate.id)} onChange={() => toggleCover(roommate.id)} />
                {roommate.name}
              </label>
            ))}
          </div>
        ) : null}
        <div className="info-banner">
          <b>while you're away</b>
          <p>{copy}</p>
        </div>
        <button type="button" className="btn btn-dark" onClick={() => void saveVacation()}>
          save changes
        </button>
        <Decor id="vacation-star" className="star-slot">
          <Star className="float-star" size={20} fill="#ffe08a" />
        </Decor>
        <TicketStub className="ticket" />
      </article>
    </div>
  );
}
