import { useMemo } from "react";
import { buildWrapped } from "../stats";
import { useHousehold } from "../store";
import { Decor } from "../components/Decor";
import { Bunny, Postcard } from "../components/illustrations";
import { Legend, Pie, RoommateCard } from "../components/ui";
import { money, thisMonth } from "../utils";

const stickerUrls = Object.entries(
  import.meta.glob("../../images/*.png", { eager: true, query: "?url", import: "default" }),
)
  .filter(([path]) => !/\/(\d+|[A-Z]|bulletin board|paper-clip|push-pin|check-empty|check-blue)\.png$/.test(path))
  .map(([, url]) => url as string)
  .sort();

function StickerRewards({ earned }: { earned: number }) {
  const total = stickerUrls.length;
  return (
    <article className="card stickers">
      <h2>sticker rewards</h2>
      <div className="sticker-grid">
        {stickerUrls.map((src, index) => (
          <img key={src} src={src} alt="" className={index < earned ? "earned" : "locked"} />
        ))}
      </div>
      <p>stickers earned: {Math.min(earned, total)} / {total}</p>
      <div className="bar"><span style={{ width: `${total ? (Math.min(earned, total) / total) * 100 : 0}%` }} /></div>
    </article>
  );
}

export function WrappedPage() {
  const { householdName, roommates, expenses, inventory, chores, history, swaps, agreedSwaps } = useHousehold();
  const poster = useMemo(
    () => buildWrapped(history, roommates, swaps, agreedSwaps, inventory),
    [history, roommates, swaps, agreedSwaps, inventory],
  );
  const doneThisWeek = chores.filter((chore) => chore.completed).length;
  const stickersEarned = Math.min(stickerUrls.length, poster.choresTogether);
  const january = expenses.filter((expense) => expense.month === thisMonth());
  const total = january.reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <div className="wrapped-page">
      <section className="only-desktop wrap-desk">
        <header className="wrap-hero">
          <div>
            <h1 className="display">roommate<br />wrapped.</h1>
            <p className="script">the household recap</p>
          </div>
          <div className="envelope">
            <article className="letter">
              <b>{poster.volume}</b>
              <p>{poster.range}</p>
              <p>household: {householdName}</p>
              <p>roomies: {roommates.length}</p>
            </article>
            <svg className="flap" viewBox="0 0 300 96" preserveAspectRatio="none" aria-hidden>
              <path d="M1.5 1.5h297L150 92Z" fill="#e9cf92" stroke="#171717" strokeWidth="3" strokeLinejoin="round" />
            </svg>
            <span className="seal" aria-hidden />
          </div>
        </header>

        <div className="wrap-stats">
          <article className="card stat">
            <p>most chores completed</p>
            <h2>{poster.mostChores.id}</h2>
            <b>{poster.mostChores.count} chores</b>
          </article>
          <article className="card stat">
            <p>most frequently swapped chore</p>
            <h2>{poster.swappedChore.name}</h2>
            <b>{poster.swappedChore.count} swaps</b>
          </article>
          <article className="card stat">
            <p>total household score</p>
            <h2 className="huge">{poster.score.toLocaleString()} pts</h2>
          </article>
          <article className="card stat">
            <p>completion streak</p>
            <h2 className="marker">{poster.streak} days</h2>
          </article>
        </div>

        <div className="wrap-mid">
          <article className="card awards">
            <h2>roommate awards</h2>
            <div className="room-grid">
              {poster.awards.map((award) => {
                const mate = roommates.find((roommate) => roommate.id === award.id);
                if (!mate) return null;
                return (
                  <RoommateCard
                    key={award.id}
                    roommate={mate}
                    extra={<><em>{award.title}</em><small>{award.blurb}</small></>}
                  />
                );
              })}
            </div>
          </article>
          <article className="card">
            <h2>chore breakdown</h2>
            <p className="quiet">by type · total {poster.choresTogether} chores</p>
            <div className="pie-row">
              <Pie slices={poster.breakdown} />
              <Legend slices={poster.breakdown.map((slice) => ({ ...slice, count: slice.count }))} />
            </div>
          </article>
          <article className="card">
            <h2>difficulty breakdown</h2>
            <div className="pie-row">
              <Pie slices={poster.difficulty} size={120} />
              <Legend slices={poster.difficulty.map((slice) => ({ label: slice.label, pct: slice.pct, color: slice.color, count: slice.count }))} />
            </div>
            <h3>time commitment</h3>
            <div className="time-bar" aria-hidden>
              {poster.time.map((slice) => (
                <span key={slice.label} style={{ width: `${slice.pct}%`, background: slice.color }} />
              ))}
            </div>
            <ul className="time-key">
              {poster.time.map((slice) => (
                <li key={slice.label}>
                  <i style={{ background: slice.color }} />
                  <span>{slice.label}</span>
                  <b>{slice.pct}%</b>
                </li>
              ))}
            </ul>
          </article>
        </div>

        <div className="wrap-bot">
          <article className="card">
            <h2>expense contributions</h2>
            <p className="quiet">shared expenses · {poster.monthLabel}</p>
            {january.map((expense) => (
              <p key={expense.id} className="bill-line"><span>{expense.name}</span><b>{money(expense.amount)}</b></p>
            ))}
            <p className="total-line">total {money(total)}</p>
            <div className="pie-row">
              <Pie
                size={110}
                slices={roommates.map((roommate, index) => ({
                  label: roommate.name,
                  pct: Math.round(100 / roommates.length),
                  color: ["#8ec5f6", "#f7b4cf", "#ffe08a", "#b7e38d", "#c9b6ef", "#ffd0b5"][index % 6] ?? "#eee",
                }))}
              />
              <ul className="legend">
                {roommates.map((roommate) => (
                  <li key={roommate.id}><span>{roommate.name}</span><b>{money(total / roommates.length)}</b></li>
                ))}
              </ul>
            </div>
          </article>
          <article className="card">
            <h2>inventory & restocks</h2>
            <table className="mini-table">
              <thead><tr><th>item</th><th>last restocked</th><th>by</th></tr></thead>
              <tbody>
                {inventory.map((item) => (
                  <tr key={item.id}><td>{item.name}</td><td>{item.lastRestocked}</td><td>{item.restockedBy}</td></tr>
                ))}
              </tbody>
            </table>
          </article>
          <StickerRewards earned={stickersEarned} />
        </div>

        <div className="wrap-foot">
          <article className="sticky sticky-blue highlights">
            <h2>household highlights</h2>
            <ul>
              {poster.highlights.map((line) => <li key={line}>{line}</li>)}
              <li>{doneThisWeek} of this week's chores are already checked off.</li>
            </ul>
            <Decor id="postcard" className="postcard-slot">
              <Postcard className="postcard" />
            </Decor>
          </article>
          <article className="sticky next-note">
            <h2>next month</h2>
            <p>beat our {poster.streak}-day streak!</p>
            <Bunny className="next-bunny" size={64} accessory="headphones" />
          </article>
        </div>
      </section>

      <section className="only-mobile m-wrap">
        <h1 className="display small">roommate<br />wrapped.</h1>
        <p className="script">the household recap</p>
        <div className="room-grid">
          {roommates.map((roommate) => <RoommateCard key={roommate.id} roommate={roommate} />)}
        </div>
        <div className="m-stats">
          <article className="card stat">
            <p>most chores completed</p>
            <h2>{poster.mostChores.id}</h2>
            <b>{poster.mostChores.count} chores</b>
          </article>
          <article className="card stat">
            <p>most swapped chore</p>
            <h2>{poster.swappedChore.name}</h2>
            <b>{poster.swappedChore.count} swaps</b>
          </article>
          <article className="card stat">
            <p>household score</p>
            <h2>{poster.score.toLocaleString()}</h2>
            <b>pts</b>
          </article>
          <article className="card stat">
            <p>completion streak</p>
            <h2>{poster.streak} days</h2>
          </article>
        </div>
        <div className="m-awards">
          {poster.mobileAwards.map((award) => (
            <article key={award.kicker} className="card">
              <p>{award.kicker}</p>
              <h2>{award.id}</h2>
              <small>{award.detail}</small>
            </article>
          ))}
        </div>
        <article className="card">
          <h2>chore breakdown</h2>
          <p className="quiet">by type · total {poster.choresTogether} chores</p>
          <div className="pie-row">
            <Pie slices={poster.breakdown} />
            <Legend slices={poster.breakdown} />
          </div>
        </article>
        <article className="card">
          <h2>difficulty breakdown</h2>
          <div className="pie-row">
            <Pie slices={poster.difficulty} size={120} />
            <Legend slices={poster.difficulty.map((slice) => ({ label: slice.label, pct: slice.pct, color: slice.color, count: slice.count }))} />
          </div>
          <h3>time commitment</h3>
          <div className="time-bar" aria-hidden>
            {poster.time.map((slice) => (
              <span key={slice.label} style={{ width: `${slice.pct}%`, background: slice.color }} />
            ))}
          </div>
          <ul className="time-key">
            {poster.time.map((slice) => (
              <li key={slice.label}>
                <i style={{ background: slice.color }} />
                <span>{slice.label}</span>
                <b>{slice.pct}%</b>
              </li>
            ))}
          </ul>
        </article>
        <article className="card">
          <h2>expense contributions</h2>
          <p className="quiet">shared expenses · {poster.monthLabel}</p>
          {january.map((expense) => (
            <p key={expense.id} className="bill-line"><span>{expense.name}</span><b>{money(expense.amount)}</b></p>
          ))}
          <p className="total-line">total {money(total)}</p>
          <div className="pie-row">
            <Pie
              size={110}
              slices={roommates.map((roommate, index) => ({
                label: roommate.name,
                pct: Math.round(100 / roommates.length),
                color: ["#8ec5f6", "#f7b4cf", "#ffe08a", "#b7e38d", "#c9b6ef", "#ffd0b5"][index % 6] ?? "#eee",
              }))}
            />
            <ul className="legend">
              {roommates.map((roommate) => (
                <li key={roommate.id}><span>{roommate.name}</span><b>{money(total / roommates.length)}</b></li>
              ))}
            </ul>
          </div>
        </article>
        <article className="card">
          <h2>inventory & restocks</h2>
          <ul className="restock-list">
            {inventory.map((item) => (
              <li key={item.id}>
                <b>{item.name}</b>
                <span>{item.lastRestocked}</span>
                <span>{item.restockedBy}</span>
              </li>
            ))}
          </ul>
        </article>
        <StickerRewards earned={stickersEarned} />
        <article className="card highlights">
          <h2>household highlights</h2>
          <ul>
            {poster.highlights.map((line) => <li key={line}>{line}</li>)}
            <li>{doneThisWeek} of this week's chores are already checked off.</li>
          </ul>
          <p>household score: {poster.score.toLocaleString()}</p>
          <Decor id="postcard" className="postcard-slot">
            <Postcard className="postcard" />
          </Decor>
        </article>
        <article className="sticky next-note">
          <h2>next month</h2>
          <p>beat our {poster.streak}-day streak!</p>
          <Bunny className="next-bunny" size={64} accessory="headphones" />
        </article>
      </section>
    </div>
  );
}
