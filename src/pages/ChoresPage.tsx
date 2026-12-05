import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useHousehold } from "../store";
import { Bunny, Disc, Heart, Polaroid, SkyPhoto, Star, Vinyl } from "../components/illustrations";
import { IconCalendar, IconList, IconMore, IconPlane, IconShare, IconSwap } from "../components/icons";
import { Check, Dots, PersonPill, Pill, ProgressMeter, RoommateCard } from "../components/ui";
import { downloadCalendar } from "../calendar";
import { cx, cycleLabel, isAwayNow, fairnessScore, money, nextResetLabel, thisMonth } from "../utils";

export function ChoresPage() {
  const household = useHousehold();
  const navigate = useNavigate();
  const [note, setNote] = useState("");
  const {
    chores, roommates, vacations, resetEvery, customDays, setReset,
    swaps, notes, addNote, expenses, currentUserId, choreFilter, setChoreFilter,
    choreSort, setChoreSort, toggleChore, openModal, showToast, integrations,
  } = household;

  const counts = {
    all: chores.length,
    mine: chores.filter((chore) => chore.assigneeId === currentUserId).length,
    collaborative: chores.filter((chore) => chore.type === "collaborative").length,
  };
  const rows = chores
    .filter((chore) => {
      if (choreFilter === "mine") return chore.assigneeId === currentUserId;
      if (choreFilter === "collaborative") return chore.type === "collaborative";
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (choreSort === "name") return a.name.localeCompare(b.name);
      if (choreSort === "score") return b.score - a.score;
      return 0;
    });
  const away = roommates.find((roommate) => isAwayNow(vacations[roommate.id]));
  const awayTrip = away ? vacations[away.id] : undefined;
  const pending = swaps.find((swap) => swap.status === "pending");
  const january = expenses.filter((expense) => expense.month === thisMonth());
  const total = january.reduce((sum, expense) => sum + expense.amount, 0);
  const yourScore = chores.filter((chore) => chore.assigneeId === currentUserId).reduce((sum, chore) => sum + chore.score, 0);
  const houseScore = chores.reduce((sum, chore) => sum + chore.score, 0);

  function pushTools(kind: "calendar" | "todo") {
    const ready = kind === "calendar"
      ? integrations.autoCalendar || integrations.google || integrations.apple
      : integrations.autoTodo || integrations.todoist || integrations.notion;
    if (!ready) {
      showToast(kind === "calendar" ? "connect a calendar first" : "connect a to-do app first");
      navigate("/schedule/integrations");
      return;
    }
    const open = chores.filter((chore) => chore.assigneeId === currentUserId && !chore.completed);
    if (kind === "calendar") {
      const count = downloadCalendar(household);
      showToast(`calendar file downloaded (${count} event${count === 1 ? "" : "s"}) — open it to add to your calendar`);
      return;
    }
    const list = open.map((chore) => `- ${chore.name}`).join("\n");
    void navigator.clipboard?.writeText(list).catch(() => undefined);
    showToast(`copied ${open.length} open chore${open.length === 1 ? "" : "s"} — paste into your to-do app`);
  }

  async function shareSchedule() {
    const link = window.location.origin + "/schedule/vote";
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      /* clipboard can be unavailable in the demo */
    }
    showToast("schedule link copied");
  }

  return (
    <div className="chores-page">
      <header className="chores-hero only-desktop">
        <div>
          <p className="kicker">our household *</p>
          <h1 className="display">chore<br />dashboard.</h1>
          <p className="script">{cycleLabel(household.lastReset, resetEvery, customDays)}</p>
        </div>
        <div className="hero-art compact">
          <Vinyl size={92} />
          <Polaroid className="tiny-polaroid tilt-r"><SkyPhoto /></Polaroid>
          <Disc size={54} className="disc-float" />
        </div>
        <div className="hero-mates room-grid">
          {roommates.map((roommate) => (
            <RoommateCard key={roommate.id} roommate={roommate} href="/roommates" />
          ))}
        </div>
      </header>

      <div className="m-page-head only-mobile">
        <h1 className="display small">chores.</h1>
        <button type="button" className="btn btn-dark tiny" onClick={() => openModal({ type: "chore" })}>+ add</button>
      </div>

      <div className="stat-row only-desktop">
        <article className="card stat-card">
          <h2>household status</h2>
          <p className="ok-pill">{chores.every((chore) => chore.completed) ? "all caught up!" : "still in progress"}</p>
          <ProgressMeter compact />
          <Bunny size={42} className="corner-bunny" />
        </article>
        <article className="card stat-card">
          <h2>reset frequency</h2>
          <select value={resetEvery} onChange={(event) => setReset(event.target.value as typeof resetEvery)} aria-label="Reset frequency">
            <option value="weekly">weekly</option>
            <option value="biweekly">biweekly</option>
            <option value="monthly">monthly</option>
            <option value="custom">custom</option>
          </select>
          <p className="quiet">next reset: {nextResetLabel(household.lastReset, resetEvery, customDays)}</p>
        </article>
        <article className="card stat-card vacation-mini">
          <h2><IconPlane size={16} /> vacation mode</h2>
          <p className="quiet">temporarily redistribute chores when a roommate is away.</p>
          {away && awayTrip?.enabled ? (
            <p className="away-pill">{away.name} is away<br />{awayTrip.from.slice(5)} – {awayTrip.to.slice(5)}</p>
          ) : <p className="away-pill">nobody is away</p>}
          <Link to="/schedule/vacation">edit</Link>
        </article>
      </div>

      <div className="chores-layout">
        <div className="chores-main">
          <article className="card table-card">
            <header className="card-head">
              <h2 className="card-title"><IconList size={18} /> master chore list</h2>
              <div className="filters" role="tablist">
                {(["all", "mine", "collaborative"] as const).map((filter) => (
                  <button key={filter} type="button" className={cx("chip", choreFilter === filter && "on")} onClick={() => setChoreFilter(filter)}>
                    {filter} ({counts[filter]})
                  </button>
                ))}
              </div>
              <button type="button" className="btn btn-dark tiny" onClick={() => openModal({ type: "chore" })}>+ add chore</button>
            </header>
            <div className="table-scroll only-desktop">
              <table className="chore-table">
                <thead>
                  <tr>
                    <th />
                    <th><button type="button" className="sort" onClick={() => setChoreSort(choreSort === "name" ? "default" : "name")}>chore</button></th>
                    <th>assigned to</th>
                    <th>difficulty</th>
                    <th>time</th>
                    <th><button type="button" className="sort" onClick={() => setChoreSort(choreSort === "score" ? "default" : "score")}>score</button></th>
                    <th>type</th>
                    <th>frequency</th>
                    <th>actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((chore) => (
                    <tr key={chore.id}>
                      <td><Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={`Mark ${chore.name}`} /></td>
                      <td><Link to={`/chores/${chore.id}`}>{chore.name}</Link></td>
                      <td><PersonPill id={chore.assigneeId} /></td>
                      <td><Dots value={chore.difficulty} /></td>
                      <td>{chore.minutes} min</td>
                      <td>+{chore.score}</td>
                      <td><Pill tone={chore.type === "collaborative" ? "purple" : "blue"}>{chore.type}</Pill></td>
                      <td>{chore.frequency}</td>
                      <td className="actions">
                        <Link className="btn tiny" to={`/swap?chore=${chore.id}`}><IconSwap size={14} /> swap</Link>
                        <details className="row-menu">
                          <summary aria-label={`More actions for ${chore.name}`}><IconMore size={16} /></summary>
                          <div>
                            <Link to={`/chores/${chore.id}`}>view detail</Link>
                            <button type="button" onClick={() => pushTools("calendar")}>add to calendar</button>
                            <button type="button" onClick={() => pushTools("todo")}>add to to-do</button>
                          </div>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-chores only-mobile">
              {rows.map((chore) => (
                <div className="m-chore" key={chore.id}>
                  <Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={chore.name} />
                  <div>
                    <Link to={`/chores/${chore.id}`}><strong>{chore.name}</strong></Link>
                    <p><Dots value={chore.difficulty} /> {chore.minutes} min · +{chore.score} · {chore.frequency}</p>
                    <PersonPill id={chore.assigneeId} />
                  </div>
                </div>
              ))}
            </div>
            <footer className="score-foot">
              <span>total score (household): <b>{houseScore} pts</b></span>
              <span>your score: <b>{yourScore} pts</b></span>
              <span className="fair">fairness score: <b>{fairnessScore(chores, roommates)}%</b></span>
            </footer>
          </article>
        </div>

        <aside className="chores-side">
          <div className="side-top">
            <article className="card only-desktop">
              <h2 className="card-title">quick actions</h2>
              <button type="button" className="btn block btn-blue" onClick={() => pushTools("calendar")}><IconCalendar size={16} /> add to calendar</button>
              <button type="button" className="btn block btn-pink" onClick={() => pushTools("todo")}><IconList size={16} /> export to to-do</button>
              <button type="button" className="btn block btn-yellow" onClick={shareSchedule}><IconShare size={16} /> share schedule</button>
            </article>

            <article className="card swap-mini">
            <h2 className="card-title">chore swap requests ({swaps.filter((swap) => swap.status === "pending").length})</h2>
              {pending ? (
                <>
                  <p><b>{roommates.find((roommate) => roommate.id === pending.fromId)?.name}</b> → <b>{roommates.find((roommate) => roommate.id === pending.toId)?.name}</b></p>
                  <p className="quiet">swap {pending.giveName} ↔ {pending.takeName}</p>
                  <div className="row-actions">
                    <Link className="btn tiny btn-dark" to={`/swap/${pending.id}`}>review</Link>
                  </div>
                </>
              ) : <p className="quiet">no open swaps. <Link to="/swap">start one</Link></p>}
            </article>
          </div>

          <article className="sticky">
            <h2>household notes <Heart size={16} /></h2>
            <ul className="note-list">
              {notes.map((item) => <li key={item.id}>{item.text}</li>)}
            </ul>
            <form
              className="note-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (!note.trim()) return;
                addNote(note);
                setNote("");
              }}
            >
              <input value={note} onChange={(event) => setNote(event.target.value)} placeholder="add a note" aria-label="Add a household note" />
              <button className="btn tiny btn-dark" type="submit">add</button>
            </form>
          </article>

          <article className="receipt only-desktop">
            <h3>household receipt</h3>
            {january.map((expense) => (
              <p key={expense.id}><span>{expense.name}</span><span>{money(expense.amount)}</span></p>
            ))}
            <p className="total"><span>total</span><span>{money(total)}</span></p>
            <Star size={18} fill="#171717" />
          </article>
        </aside>
      </div>
    </div>
  );
}
