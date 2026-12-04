import { Link, useParams } from "react-router-dom";
import { useHousehold } from "../store";
import { Polaroid, SinkSketch, Star } from "../components/illustrations";
import { IconSwap } from "../components/icons";
import { Back, Check, Dots, PersonPill, Pill, RemindButton } from "../components/ui";

export function ChoreDetailPage() {
  const { id } = useParams();
  const { chores, toggleChore } = useHousehold();
  const chore = chores.find((item) => item.id === id);

  if (!chore) {
    return (
      <div className="detail-page">
        <Back to="/chores" label="back to chores" />
        <article className="card"><p>that chore isn't on the list anymore.</p></article>
      </div>
    );
  }

  return (
    <div className="detail-page">
      <Back to="/chores" label="back to chores" />
      <article className="card detail-card">
        <Star className="doodle d1" size={22} fill="#ffe08a" />
        <Star className="doodle d2" size={18} />
        <div className="detail-title">
          <Check checked={chore.completed} onClick={() => toggleChore(chore.id)} label={chore.name} />
          <h1>{chore.name}</h1>
        </div>
        <div className="detail-grid">
          <Polaroid className="detail-photo"><SinkSketch /></Polaroid>
          <dl className="meta-list">
            <div><dt>assigned to</dt><dd><PersonPill id={chore.assigneeId} /></dd></div>
            <div><dt>type</dt><dd><Pill tone={chore.type === "collaborative" ? "purple" : "blue"}>{chore.type}</Pill></dd></div>
            <div><dt>difficulty</dt><dd><Dots value={chore.difficulty} /></dd></div>
            <div><dt>time</dt><dd>{chore.minutes} min</dd></div>
            <div><dt>score</dt><dd>+{chore.score} pts</dd></div>
            <div><dt>reset</dt><dd>{chore.frequency}</dd></div>
          </dl>
        </div>
        <button type="button" className="btn btn-dark block big" onClick={() => toggleChore(chore.id)}>
          {chore.completed ? "completed" : "mark as complete!"}
        </button>
        <div className="action-stack">
          <RemindButton kind="calendar" choreName={chore.name} />
          <RemindButton kind="todo" choreName={chore.name} />
          <Link className="btn block" to={`/swap?chore=${chore.id}`}><IconSwap size={16} /> request chore switch</Link>
        </div>
      </article>
    </div>
  );
}
