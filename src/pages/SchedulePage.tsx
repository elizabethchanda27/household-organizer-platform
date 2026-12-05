import { useState } from "react";
import { Link } from "react-router-dom";
import { Decor } from "../components/Decor";
import { PlaneDoodle, Star } from "../components/illustrations";
import { Check, PersonPill, ProfileFace, ProgressMeter, RoommateCard, ScrollBox } from "../components/ui";
import { useHousehold } from "../store";
import type { Roommate, Vacation } from "../types";
import { addDays, cx, cycleLabel, cycleStart, money, nextResetDate, nextResetLabel, prettyDate, splitAmount, thisMonth, todayIso } from "../utils";

export function SchedulePage() {
  const household = useHousehold();
  const [draft, setDraft] = useState("");
  const [editingSchedule, setEditingSchedule] = useState(false);
  const {
    roommates, chores, resetEvery, customDays, setReset, setCustomDays, vacations, setVacation,
    votes, yourVote, comments, addComment, finalizeSchedule, scheduleFinalized, agreedSwaps,
    inventory, requestRestock, undoRestock, expenses, openModal, toggleChore, assignChore,
    lastReset, startNewCycle,
  } = household;
  const week = cycleLabel(lastReset, resetEvery, customDays);
  const january = expenses.filter((expense) => expense.month === thisMonth());
  const monthTotal = january.reduce((sum, expense) => sum + expense.amount, 0);
  const approved = votes.filter((vote) => vote.choice === "approve").length;

  return (
    <div className="schedule-page">
      <header className="sched-hero">
        <div>
          <h1 className="display small">roommates & scheduling</h1>
          <p className="script">manage the people, plan the chores, and keep things fair.</p>
        </div>
        <PlaneDoodle className="sched-plane" />
      </header>

      <div className="sched-grid">
        <ScheduleCalendar vacations={vacations} roommates={roommates} cycleStart={cycleStart(lastReset)} cycleEnd={addDays(nextResetDate(lastReset, resetEvery, customDays), -1)} />
        <article className="card">
          <h2><span>01</span> roommates</h2>
          <ScrollBox className="sched-mates-scroll">
            <div className="room-grid">
              {roommates.map((roommate) => (
                <RoommateCard key={roommate.id} roommate={roommate} href="/roommates" />
              ))}
              <button type="button" className="room-polaroid add" onClick={() => openModal({ type: "invite" })}>
                <strong>+</strong>
                <span>add roommate</span>
              </button>
            </div>
          </ScrollBox>
        </article>

        <article className="card">
          <h2><span>02</span> chore reset</h2>
          <label className="field">
            <span>reset frequency</span>
            <select value={resetEvery} onChange={(event) => setReset(event.target.value as typeof resetEvery)}>
              <option value="weekly">weekly — every 7 days</option>
              <option value="biweekly">biweekly — every 14 days</option>
              <option value="monthly">monthly — every 30 days</option>
              <option value="custom">custom</option>
            </select>
          </label>
          {resetEvery === "custom" ? (
            <label className="field">
              <span>days</span>
              <input type="number" min={1} max={90} value={customDays} onChange={(event) => setCustomDays(Number(event.target.value) || 1)} />
            </label>
          ) : null}
          <p className="quiet">current cycle: {week}</p>
          <p className="quiet">next reset: {nextResetLabel(lastReset, resetEvery, customDays)} — chores rotate to the next roommate (skipping anyone on vacation).</p>
          <button
            type="button"
            className="btn tiny btn-dark corner-btn"
            onClick={() => {
              if (window.confirm("start a new cycle now? everyone's chores rotate and get unchecked.")) startNewCycle();
            }}
          >
            start new cycle now
          </button>
        </article>

        <article className="card">
          <h2><span>✈</span> vacation mode</h2>
          {roommates.map((roommate) => {
            const trip = vacations[roommate.id];
            return (
              <div className="away-line" key={roommate.id}>
                <span>{roommate.isYou ? "you" : roommate.name}</span>
                {trip?.enabled ? <small>{prettyDate(trip.from)} – {prettyDate(trip.to)}</small> : <small>available</small>}
                <button
                  type="button"
                  className={cx("switch", trip?.enabled && "on")}
                  aria-label={`${roommate.name} vacation`}
                  aria-pressed={Boolean(trip?.enabled)}
                  onClick={() => setVacation(roommate.id, { enabled: !trip?.enabled })}
                >
                  <span />
                </button>
              </div>
            );
          })}
          <div className="corner-actions">
            <Link className="btn tiny btn-dark" to="/schedule/vacation">edit dates & preferences</Link>
            <Link className="btn tiny btn-dark" to="/schedule/integrations">reminders & integrations</Link>
          </div>
        </article>

        <article className="card span-tall">
          <div className="card-head">
            <h2><span>03</span> finalize chore schedule</h2>
            <button type="button" className="btn tiny" onClick={() => setEditingSchedule((on) => !on)}>
              {editingSchedule ? "done" : "edit"}
            </button>
          </div>
          <p className="quiet">{week}</p>
          <div className="sched-chores">
            {chores.map((chore) => (
              <div key={chore.id} className="sched-chore">
                <Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={chore.name} />
                <span>{chore.name}</span>
                {editingSchedule ? (
                  <select
                    aria-label={`assign ${chore.name}`}
                    value={chore.assigneeId}
                    onChange={(event) => assignChore(chore.id, event.target.value)}
                  >
                    {roommates.map((roommate) => (
                      <option key={roommate.id} value={roommate.id}>{roommate.isYou ? `${roommate.name} (you)` : roommate.name}</option>
                    ))}
                    <option value="collaborative">everyone</option>
                  </select>
                ) : (
                  <PersonPill id={chore.assigneeId} />
                )}
                <small>{chore.frequency}</small>
              </div>
            ))}
          </div>
          <button type="button" className="btn btn-dark" onClick={finalizeSchedule}>
            {scheduleFinalized ? "schedule sent ✓" : "finalize schedule"}
          </button>
        </article>

        <article className="card" id="vote">
          <h2><span>04</span> roommate vote</h2>
          <p className="quiet">proposed schedule · {week}</p>
          <ul className="vote-people">
            {votes.map((vote) => {
              const roommate = roommates.find((item) => item.id === vote.roommateId);
              const choice = vote.roommateId === household.currentUserId && yourVote ? yourVote : vote.choice;
              return (
                <li key={vote.roommateId}>
                  <ProfileFace size={36} value={roommate?.accessory} />
                  <span>{roommate?.isYou ? "you" : roommate?.name}</span>
                  <b className={cx("vote-tag", choice)}>{choice === "pending" ? "waiting" : choice === "approve" ? "approve" : "request changes"}</b>
                </li>
              );
            })}
          </ul>
          <p className="quiet">approve ({approved}/{votes.length})</p>
          <div className="row-actions">
            <Link className="btn btn-dark tiny" to="/schedule/vote">open ballot</Link>
          </div>
        </article>

        <article className="card">
          <h2><span>05</span> comments & notes</h2>
          <div className="thread">
            {comments.map((comment) => {
              const roommate = roommates.find((item) => item.id === comment.roommateId);
              return (
                <div key={comment.id} className="bubble">
                  <ProfileFace size={28} value={roommate?.accessory} />
                  <div>
                    <p>{comment.text}</p>
                    <small>{roommate?.name} · {comment.time}</small>
                  </div>
                </div>
              );
            })}
          </div>
          <form
            className="note-form"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              addComment(draft);
              setDraft("");
            }}
          >
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="add a note…" aria-label="Add a comment" />
            <button className="btn tiny btn-dark" type="submit">send</button>
          </form>
        </article>

        <article className="card agreed-card">
          <h2><span>06</span> agreed chore swaps</h2>
          {agreedSwaps.map((swap) => {
            const left = roommates.find((roommate) => roommate.id === swap.leftId);
            const right = roommates.find((roommate) => roommate.id === swap.rightId);
            return (
              <div key={swap.id} className="agreed-swap">
                <div className="swap-squares">
                  <article className={cx("swap-square", left?.color)}>
                    <ProfileFace size={52} value={left?.accessory} />
                    <strong>{left?.name}</strong>
                    <span>{swap.leftChore}</span>
                  </article>
                  <span className="swap-arrows" aria-hidden>⇄</span>
                  <article className={cx("swap-square", right?.color)}>
                    <ProfileFace size={52} value={right?.accessory} />
                    <strong>{right?.name}</strong>
                    <span>{swap.rightChore}</span>
                  </article>
                </div>
                <div className="swap-meta">
                  <small>{swap.when}</small>
                  <span className="pill green">agreed</span>
                </div>
              </div>
            );
          })}
          <Link className="btn tiny btn-dark corner-btn" to="/swap">request another switch</Link>
        </article>

        <article className="card">
          <h2><span>07</span> progress</h2>
          <ProgressMeter />
          <div className="mini-bars">
            {roommates.map((roommate) => {
              const mine = chores.filter((chore) => chore.assigneeId === roommate.id);
              const done = mine.filter((chore) => chore.completed).length;
              const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
              return (
                <div key={roommate.id} className="bar-row">
                  <span>{roommate.name}</span>
                  <div className="bar thin"><span style={{ width: `${pct}%` }} /></div>
                  <b>{mine.length ? `${done}/${mine.length}` : "—"}</b>
                </div>
              );
            })}
          </div>
        </article>

        <article className="card">
          <h2><span>08</span> inventory</h2>
          {inventory.slice(0, 4).map((item) => (
            <div className="inv-line" key={item.id}>
              <span>{item.name}</span>
              <small>{item.stockLabel}</small>
              {item.status === "ok" || item.status === "good" ? <b className="pill green">in stock</b> : (
                <button type="button" className="btn tiny" onClick={() => item.requested ? undoRestock(item.id) : requestRestock(item.id)}>
                  {item.requested ? "undo" : "request restock"}
                </button>
              )}
            </div>
          ))}
          <Link className="btn tiny btn-dark corner-btn" to="/inventory">open inventory</Link>
        </article>

        <article className="card expense-mini">
          <h2><span>09</span> shared expenses</h2>
          <p className="big-money">{money(monthTotal)}</p>
          <p className="quiet">january total</p>
          {january.slice(0, 4).map((expense) => {
            const share = splitAmount(expense.amount, roommates.length)[0] ?? 0;
            return (
              <p key={expense.id} className="bill-line">
                <span>{expense.name}</span>
                <span>{money(expense.amount)}</span>
                <small>{money(share)} each</small>
                <b className={cx("pill", expense.status === "paid" ? "green" : "yellow")}>{expense.status}</b>
              </p>
            );
          })}
          <Link className="btn tiny btn-dark corner-btn" to="/expenses">open expense tracker</Link>
          <Decor id="schedule-star" className="star-slot">
            <Star className="float-star" size={18} fill="#ffe08a" />
          </Decor>
        </article>
      </div>
    </div>
  );
}

function ScheduleCalendar({ vacations, roommates, cycleStart, cycleEnd }: {
  vacations: Record<string, Vacation>;
  roommates: Roommate[];
  cycleStart: string;
  cycleEnd: string;
}) {
  const [cursor, setCursor] = useState(() => new Date(`${todayIso()}T00:00:00`));
  const [fields, setFields] = useState(() => {
    const [y, m, d] = todayIso().split("-");
    return { day: String(Number(d)), month: String(Number(m)), year: y! };
  });
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const selected = cursor.getDate();
  const monthName = cursor.toLocaleString("en-US", { month: "long" }).toLowerCase();
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [...Array.from({ length: first }, () => 0), ...Array.from({ length: count }, (_, index) => index + 1)];
  const away = awayDays(vacations, roommates, year, month);

  function show(date: Date) {
    setCursor(date);
    setFields({
      day: String(date.getDate()),
      month: String(date.getMonth() + 1),
      year: String(date.getFullYear()),
    });
  }

  function moveMonth(amount: number) {
    const target = new Date(year, month + amount, 1);
    const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
    target.setDate(Math.min(selected, last));
    show(target);
  }

  function commit(next = fields) {
    const y = Number(next.year);
    const m = Number(next.month);
    const d = Number(next.day);
    if (!Number.isInteger(y) || y < 1 || y > 9999) return false;
    if (!Number.isInteger(m) || m < 1 || m > 12) return false;
    if (!Number.isInteger(d) || d < 1) return false;
    const last = new Date(y, m, 0).getDate();
    show(new Date(y, m - 1, Math.min(d, last)));
    return true;
  }

  function edit(key: "day" | "month" | "year", value: string) {
    const cleaned = value.replace(/\D/g, "").slice(0, key === "year" ? 4 : 2);
    const next = { ...fields, [key]: cleaned };
    setFields(next);
    const number = Number(cleaned);
    if (!cleaned) return;
    if (key === "day" && ((number >= 4 && number <= 9) || cleaned.length === 2)) commit(next);
    if (key === "month" && ((number >= 2 && number <= 9) || cleaned.length === 2)) commit(next);
    if (key === "year" && cleaned.length === 4) commit(next);
  }

  function restore() {
    if (!commit()) {
      setFields({ day: String(selected), month: String(month + 1), year: String(year) });
    }
  }

  return (
    <article className="card sched-cal">
      <header className="cal-head">
        <h2>{monthName} {selected}, {year}</h2>
        <div className="cal-nav">
          <label>
            day
            <input aria-label="day" inputMode="numeric" value={fields.day} onChange={(event) => edit("day", event.target.value)} onBlur={restore} />
          </label>
          <label>
            month
            <input aria-label="month" inputMode="numeric" value={fields.month} onChange={(event) => edit("month", event.target.value)} onBlur={restore} />
          </label>
          <label>
            year
            <input className="year" aria-label="year" inputMode="numeric" value={fields.year} onChange={(event) => edit("year", event.target.value)} onBlur={restore} />
          </label>
          <div className="cal-arrows">
            <button type="button" aria-label="previous month" onClick={() => moveMonth(-1)}>‹</button>
            <button type="button" aria-label="next month" onClick={() => moveMonth(1)}>›</button>
          </div>
        </div>
      </header>
      <div className="cal-week">
        <span>sun</span><span>mon</span><span>tue</span><span>wed</span><span>thu</span><span>fri</span><span>sat</span>
      </div>
      <div className="cal-grid">
        {cells.map((day, index) => day === 0 ? (
          <div key={`empty-${index}`} className="cal-day empty" />
        ) : (
          <button
            key={day}
            type="button"
            className={cx("cal-day", day === selected && "on", inCycle(year, month, day, cycleStart, cycleEnd) && "week", away.has(day) && "away")}
            aria-pressed={day === selected}
            onClick={() => show(new Date(year, month, day))}
          >
            {day}
            {away.has(day) ? <i /> : null}
          </button>
        ))}
      </div>
      <p className="cal-key">
        <i className="week" /> this cycle
        {away.size > 0 ? <><i className="away" /> away</> : null}
      </p>
    </article>
  );
}

function awayDays(vacations: Record<string, Vacation>, roommates: Roommate[], year: number, month: number) {
  const marks = new Set<number>();
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  roommates.forEach((roommate) => {
    const trip = vacations[roommate.id];
    if (!trip?.enabled) return;
    const from = new Date(`${trip.from}T00:00:00`);
    const to = new Date(`${trip.to}T00:00:00`);
    const start = from > monthStart ? from : monthStart;
    const end = to < monthEnd ? to : monthEnd;
    if (start > end) return;
    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) marks.add(date.getDate());
  });
  return marks;
}

function inCycle(year: number, month: number, day: number, start: string, end: string) {
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = `${year}-${pad(month + 1)}-${pad(day)}`;
  return start <= iso && iso <= end;
}
