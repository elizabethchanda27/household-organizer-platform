import { Link } from "react-router-dom";
import { weekDays } from "../data";
import { useHousehold } from "../store";
import { Decor } from "../components/Decor";
import { Heart, Polaroid, SkyPhoto, Star, Vinyl, Barcode } from "../components/illustrations";
import { IconArrow, IconBars, IconBox, IconCalendar, IconCard, IconClipboard, IconGear, IconPlus, IconSpark, IconSwap, IconUsers } from "../components/icons";
import { Check, MiniBunny, Pill, ProgressMeter, RoommateCard, ScrollBox } from "../components/ui";
import { Dots } from "../components/ui";
import { cx, cycleLabel, prettyDate, prettyRange, thisMonth } from "../utils";

export function HomePage() {
  const { householdName, lastReset, resetEvery, customDays, chores, roommates, goals, upNext, expenses, vacations, toggleChore, toggleGoal, toggleUpNext, openModal } = useHousehold();
  const dates = expenses.filter((expense) => expense.month === thisMonth());
  const awayLabel = (id: string) => {
    const trip = vacations[id];
    return trip?.enabled ? `away · ${prettyRange(trip.from, trip.to)}` : "home";
  };
  const preview = chores.filter((chore) => chore.onHome);

  return (
    <div className="home">
      <section className="only-desktop">
        <div className="home-hero">
          <div className="home-title">
            <h1 className="display">welcome home!</h1>
            <p className="home-sub"><span className="marker">{householdName}</span> <Star size={18} fill="#ffe08a" /></p>
          </div>
          <div className="hero-art">
            <Decor id="home-polaroid" className="sky-slot">
              <Polaroid tape="blue" className="tilt-l sky-card"><SkyPhoto /></Polaroid>
            </Decor>
            <Decor id="home-vinyl" className="vinyl-slot">
              <Vinyl size={108} className="vinyl-float" />
            </Decor>
            <Decor id="home-star" className="star-slot">
              <Star className="float-star" size={22} />
            </Decor>
            <Decor id="home-phones" className="phones-slot">
              <span className="hero-phones" role="img" aria-label="headphones" />
            </Decor>
          </div>
          <aside className="sticky tilt-r">
            <h2>this week <Heart size={18} /></h2>
            <ScrollBox className="week-goals-scroll">
              <div className="week-goals">
                {goals.map((goal) => (
                  <label key={goal.id} className={cx("goal", goal.done && "done")}>
                    <Check checked={goal.done} onClick={() => toggleGoal(goal.id)} label={goal.label} />
                    {goal.label}
                  </label>
                ))}
              </div>
            </ScrollBox>
          </aside>
        </div>

        <div className="home-mid">
          <article className="card">
            <h2 className="card-title">household progress</h2>
            <ProgressMeter />
          </article>
          <article className="card">
            <h2 className="card-title">quick actions</h2>
            <div className="qa-grid">
              <button type="button" className="qa blue" onClick={() => openModal({ type: "chore" })}><IconPlus /> add chore</button>
              <button type="button" className="qa pink" onClick={() => openModal({ type: "invite" })}><IconUsers /> invite roommate</button>
              <Link className="qa yellow" to="/swap"><IconSwap /> swap chore</Link>
              <button type="button" className="qa gray" onClick={() => openModal({ type: "calendar" })}><IconCalendar /> sync to calendar</button>
            </div>
          </article>
        </div>

        <div className="home-bot">
          <article className="card">
            <header className="card-head">
              <h2 className="card-title">this week's chores</h2>
              <button type="button" className="btn btn-dark tiny" onClick={() => openModal({ type: "chore" })}>+ add chore</button>
            </header>
            <div className="chore-lines">
              {preview.map((chore) => (
                <div className="chore-line" key={chore.id}>
                  <Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={chore.name} />
                  <Link to={`/chores/${chore.id}`} className={cx(chore.completed && "done-name")}>{chore.name}</Link>
                  <Dots value={chore.difficulty} />
                  <span className="muted">{chore.minutes} min</span>
                  <Pill tone={chore.type === "collaborative" ? "yellow" : "blue"}>{chore.type === "collaborative" ? "collab" : "individual"}</Pill>
                  <MiniBunny id={chore.assigneeId} />
                </div>
              ))}
            </div>
          </article>
          <div className="home-rail">
          <article className="card room-card-home">
            <header className="card-head">
              <h2 className="card-title">our roommates <Heart size={18} /></h2>
            </header>
            <ScrollBox className="room-card-scroll">
              <div className="room-grid">
                {roommates.map((roommate) => (
                  <RoommateCard
                    key={roommate.id}
                    roommate={roommate}
                    href="/roommates"
                    badge={{ away: Boolean(vacations[roommate.id]?.enabled), label: awayLabel(roommate.id) }}
                  />
                ))}
              </div>
            </ScrollBox>
          </article>
          <article className="card">
            <h2 className="card-title">vacation mode</h2>
            <ul className="home-away">
              {roommates.map((roommate) => {
                const away = Boolean(vacations[roommate.id]?.enabled);
                return (
                  <li key={roommate.id}>
                    <b>{roommate.name}</b>
                    <Pill tone={away ? "blue" : "green"}>{awayLabel(roommate.id)}</Pill>
                  </li>
                );
              })}
            </ul>
            <Link className="btn tiny corner-btn" to="/schedule/vacation">edit</Link>
          </article>
          </div>
        </div>

        <div className="home-bot home-week">
          <article className="card">
            <h2 className="card-title">weekly schedule</h2>
            <div className="week-table">
              {weekDays.map((day) => (
                <div key={day.key} className="week-col">
                  <strong>{day.key}</strong>
                  <small>{day.date}</small>
                  <div className="week-chips">
                    {day.chips.length === 0 ? <span className="dash">—</span> : day.chips.map((chip) => (
                      <Link key={chip.label} to="/chores" className={cx("chip", chip.tone)}>{chip.label}</Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </article>
          <div className="home-dates">
            <article className="card up-next">
              <header className="card-head">
                <h2 className="card-title">up next <IconArrow size={18} /></h2>
              </header>
              {upNext.map((item) => (
                <div className="next-row" key={item.id}>
                  <Check checked={item.done} onClick={() => toggleUpNext(item.id)} label={item.label} />
                  {item.href ? <Link to={item.href}>{item.label}</Link> : <span>{item.label}</span>}
                  <span className={cx("due", item.urgent && "urgent")}>{item.due}</span>
                </div>
              ))}
              <Barcode className="up-barcode" />
            </article>
            <article className="card">
              <header className="card-head">
                <h2 className="card-title">important dates</h2>
                <Star size={18} fill="#ffe08a" />
              </header>
              {dates.map((expense) => (
                <p key={expense.id} className="date-line">
                  <b>{prettyDate(expense.due)}</b>
                  <span>{expense.name}</span>
                  <em className={cx("status", expense.status === "paid" ? "ok" : expense.status === "due soon" ? "soon" : "pending")}>{expense.status}</em>
                </p>
              ))}
              <Link className="btn tiny corner-btn" to="/expenses">edit dates</Link>
            </article>
          </div>
        </div>
      </section>

      <section className="mobile-home only-mobile">
        <div className="home-hero">
          <div className="home-title">
            <h1 className="display">welcome home!</h1>
            <p className="home-sub"><span className="marker">{householdName}</span> <Star size={18} fill="#ffe08a" /></p>
          </div>
          <div className="hero-art">
            <Decor id="home-polaroid" className="sky-slot">
              <Polaroid tape="blue" className="tilt-l sky-card"><SkyPhoto /></Polaroid>
            </Decor>
            <Decor id="home-vinyl" className="vinyl-slot">
              <Vinyl size={108} className="vinyl-float" />
            </Decor>
            <Decor id="home-star" className="star-slot">
              <Star className="float-star" size={22} />
            </Decor>
            <Decor id="home-phones" className="phones-slot">
              <span className="hero-phones" role="img" aria-label="headphones" />
            </Decor>
          </div>
          <aside className="sticky tilt-r">
            <h2>this week <Heart size={18} /></h2>
            <div className="week-goals">
              {goals.map((goal) => (
                <label key={goal.id} className={cx("goal", goal.done && "done")}>
                  <Check checked={goal.done} onClick={() => toggleGoal(goal.id)} label={goal.label} />
                  {goal.label}
                </label>
              ))}
            </div>
          </aside>
        </div>
        <p className="week-pill">{cycleLabel(lastReset, resetEvery, customDays)}</p>
        <article className="card">
          <h2 className="card-title">household status</h2>
          <ProgressMeter />
        </article>
        <article className="card">
          <h2 className="card-title">quick actions</h2>
          <div className="qa-grid">
            <button type="button" className="qa blue" onClick={() => openModal({ type: "chore" })}><IconPlus /> add chore</button>
            <button type="button" className="qa pink" onClick={() => openModal({ type: "invite" })}><IconUsers /> invite roommate</button>
            <Link className="qa yellow" to="/swap"><IconSwap /> swap chore</Link>
            <button type="button" className="qa gray" onClick={() => openModal({ type: "calendar" })}><IconCalendar /> sync to calendar</button>
          </div>
        </article>
        <article className="card">
          <header className="card-head">
            <h2 className="card-title">this week's chores</h2>
            <button type="button" className="btn btn-dark tiny" onClick={() => openModal({ type: "chore" })}>+ add</button>
          </header>
          <div className="chore-lines">
            {preview.map((chore) => (
              <div className="m-home-chore" key={chore.id}>
                <Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={chore.name} />
                <div>
                  <Link to={`/chores/${chore.id}`} className={cx(chore.completed && "done-name")}>{chore.name}</Link>
                  <p><Dots value={chore.difficulty} /> {chore.minutes} min · <Pill tone={chore.type === "collaborative" ? "yellow" : "blue"}>{chore.type === "collaborative" ? "collab" : "individual"}</Pill></p>
                </div>
                <MiniBunny id={chore.assigneeId} />
              </div>
            ))}
          </div>
        </article>
        <article className="card">
          <h2 className="card-title">our roommates <Heart size={18} /></h2>
          <div className="room-grid">
            {roommates.map((roommate) => (
              <RoommateCard
                key={roommate.id}
                roommate={roommate}
                href="/roommates"
                badge={{ away: Boolean(vacations[roommate.id]?.enabled), label: awayLabel(roommate.id) }}
              />
            ))}
          </div>
        </article>
        <article className="card">
          <header className="card-head">
            <h2 className="card-title">vacation mode</h2>
          </header>
          <ul className="home-away">
            {roommates.map((roommate) => {
              const away = Boolean(vacations[roommate.id]?.enabled);
              return (
                <li key={roommate.id}>
                  <b>{roommate.name}</b>
                  <Pill tone={away ? "blue" : "green"}>{awayLabel(roommate.id)}</Pill>
                </li>
              );
            })}
          </ul>
          <Link className="btn tiny corner-btn" to="/schedule/vacation">edit</Link>
        </article>
        <div className="m-grid">
          <Link to="/chores"><IconClipboard /> chores</Link>
          <Link to="/schedule"><IconCalendar /> schedule</Link>
          <Link to="/roommates"><IconUsers /> roommates</Link>
          <Link to="/expenses"><IconCard /> expenses</Link>
          <Link to="/inventory"><IconBox /> inventory</Link>
          <Link to="/tracker"><IconBars /> tracker</Link>
          <Link to="/wrapped"><IconSpark /> wrapped</Link>
          <button type="button" onClick={() => openModal({ type: "settings" })}><IconGear /> settings</button>
        </div>
        <article className="card">
          <h2 className="card-title">weekly schedule</h2>
          <div className="week-scroll">
            <div className="week-table">
              {weekDays.map((day) => (
                <div key={day.key} className="week-col">
                  <strong>{day.key}</strong>
                  <small>{day.date}</small>
                  <div className="week-chips">
                    {day.chips.length === 0 ? <span className="dash">—</span> : day.chips.map((chip) => (
                      <Link key={chip.label} to="/chores" className={cx("chip", chip.tone)}>{chip.label}</Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </article>
        <article className="card">
          <h2 className="card-title">important dates</h2>
          {dates.map((expense) => (
            <p key={expense.id} className="date-line">
              <b>{prettyDate(expense.due)}</b>
              <span>{expense.name}</span>
              <em className={cx("status", expense.status === "paid" ? "ok" : expense.status === "due soon" ? "soon" : "pending")}>{expense.status}</em>
            </p>
          ))}
          <Link className="btn tiny corner-btn" to="/expenses">edit dates</Link>
        </article>
        <article className="card">
          <h2 className="card-title">up next</h2>
          {upNext.map((item) => (
            <div className="next-row" key={item.id}>
              <Check checked={item.done} onClick={() => toggleUpNext(item.id)} label={item.label} />
              {item.href ? <Link to={item.href}>{item.label}</Link> : <span>{item.label}</span>}
              <Pill tone={item.urgent ? "pink" : "blue"}>{item.due}</Pill>
            </div>
          ))}
        </article>
      </section>
    </div>
  );
}
