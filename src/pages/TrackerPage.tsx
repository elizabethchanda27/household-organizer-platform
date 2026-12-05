import { useMemo } from "react";
import { buildTracker } from "../stats";
import { useHousehold } from "../store";
import { Decor } from "../components/Decor";
import { Bars, Donut, Legend, Pie, RoommateCard } from "../components/ui";
import type { TrackerPerson } from "../types";
import { weekProgress } from "../utils";

const emptyPerson: TrackerPerson = {
  pct: 0,
  done: 0,
  total: 0,
  score: 0,
  switched: 0,
  collab: 0,
  slices: [],
};

export function TrackerPage() {
  const { month, setMonth, trackerRoommate, setTrackerRoommate, roommates, chores, history, swaps, theme } = useHousehold();
  const pack = useMemo(() => buildTracker(history, roommates, swaps, month), [history, roommates, swaps, month]);
  const denom = pack.completed + pack.inProgress + pack.missed;
  const householdPct = denom ? Math.round((pack.completed / denom) * 100) : 0;
  const selected = pack.people[trackerRoommate] ?? emptyPerson;
  const selectedMate = roommates.find((roommate) => roommate.id === trackerRoommate) ?? roommates[0];
  const week = weekProgress(chores);

  return (
    <div className="tracker-page">
      <header className="page-head">
        <div>
          <h1 className="display small">roommate chore tracker</h1>
          <p className="script">see completion rates and chore types for each roommate.</p>
        </div>
        <div className="month-stack">
          <Decor id="tracker-bunny" className="decor-inline">
            <span className="month-bunny" role="img" aria-label="bunny" />
          </Decor>
          <label className="month-select">
            <span className="sr">month</span>
            <select value={month} onChange={(event) => setMonth(event.target.value as typeof month)}>
              <option value="this month">this month</option>
              <option value="last month">last month</option>
            </select>
          </label>
        </div>
      </header>
      <p className="quiet">this week: {week.done} / {week.total} chores checked off.</p>

      <div className="track-top">
        <article className="card donut-card">
          <Donut value={householdPct} label={`${householdPct}%`} sub="completion" color="#8ec5f6" track="#f7d5e3" />
          <ul className="legend plain">
            <li><i style={{ background: "#8ec5f6" }} /> completed ({pack.completed})</li>
            <li><i style={{ background: "#f7d5e3" }} /> in progress ({pack.inProgress})</li>
            <li><i style={{ background: "#efe6d6" }} /> missed ({pack.missed})</li>
          </ul>
        </article>
        <article className="card">
          <h2 className="card-title">chore type breakdown</h2>
          <Bars slices={pack.types} />
        </article>
      </div>

      <div className="room-grid mate-stats only-desktop">
        {roommates.map((roommate) => {
          const stats = pack.people[roommate.id] ?? emptyPerson;
          const selected = trackerRoommate === roommate.id;
          return (
            <RoommateCard
              key={roommate.id}
              roommate={roommate}
              selected={selected}
              accessory={selected ? "crown" : roommate.accessory}
              stat={<Donut value={stats.pct} size={72} thickness={8} color={ringColor(roommate.color)} track="#f3e6ea" label={`${stats.pct}%`} />}
              onClick={() => setTrackerRoommate(roommate.id)}
            />
          );
        })}
      </div>

      <article className="card person-detail only-desktop">
        <PersonDetail name={selectedMate?.name ?? "roommate"} stats={selected} theme={theme} />
      </article>

      <div className="only-mobile m-track">
        <div className="room-grid">
          {roommates.map((roommate) => {
            const stats = pack.people[roommate.id] ?? emptyPerson;
            const selected = trackerRoommate === roommate.id;
            return (
              <RoommateCard
                key={roommate.id}
                roommate={roommate}
                selected={selected}
                accessory={selected ? "crown" : roommate.accessory}
                stat={<Donut value={stats.pct} size={64} thickness={8} color={ringColor(roommate.color, theme)} track={theme === "dark" ? "#ffffff" : "#f3e6ea"} label={`${stats.pct}%`} />}
                onClick={() => setTrackerRoommate(roommate.id)}
              />
            );
          })}
        </div>
        {selectedMate ? (
          <article className="card person-detail">
            <PersonDetail name={selectedMate.name} stats={selected} theme={theme} />
          </article>
        ) : null}
      </div>
    </div>
  );
}

function PersonDetail({ name, stats, theme }: { name: string; stats: TrackerPerson; theme: string }) {
  return (
    <div className="detail-split">
      <div>
        <h2>{name}'s progress</h2>
        <Donut value={stats.pct} size={150} label={`${stats.pct}%`} sub={`${stats.done} / ${stats.total} chores`} color={theme === "dark" ? "#e56b9a" : "#f7b4cf"} track={theme === "dark" ? "#3a3340" : "#e7e7ea"} />
      </div>
      <dl className="stat-dl">
        <div><dt>total score</dt><dd>{stats.score} pts</dd></div>
        <div><dt>completed</dt><dd>{stats.done}</dd></div>
        <div><dt>switched</dt><dd>{stats.switched}</dd></div>
        <div><dt>collaborative</dt><dd>{stats.collab}</dd></div>
      </dl>
      <div>
        <h3>chore type breakdown</h3>
        <div className="pie-row">
          <Legend slices={stats.slices} />
          <Pie slices={stats.slices} size={168} />
        </div>
      </div>
    </div>
  );
}

function ringColor(color: string, theme = "light") {
  if (theme === "dark") {
    if (color === "blue") return "#3b7fd4";
    if (color === "yellow") return "#e2b423";
    if (color === "pink") return "#e56b9a";
    if (color === "green") return "#3c9a62";
    return "#8b6fd4";
  }
  if (color === "blue") return "#8ec5f6";
  if (color === "yellow") return "#ffe08a";
  if (color === "pink") return "#f7b4cf";
  if (color === "green") return "#b7e38d";
  return "#c9b6ef";
}
