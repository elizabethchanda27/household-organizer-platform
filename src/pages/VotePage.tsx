import { useState } from "react";
import { Back, PersonPill } from "../components/ui";
import { DEMO_WEEK } from "../data";
import { useHousehold } from "../store";
import { Bunny, Disc, Star } from "../components/illustrations";
import { cx } from "../utils";

const BALLOT = ["dishes", "trash", "bathroom", "vacuum"];

export function VotePage() {
  const { chores, yourVote, voteComment, setVoteComment, submitVote, scheduleFinalized } = useHousehold();
  const [choice, setChoice] = useState<"approve" | "changes" | null>(yourVote);
  const [error, setError] = useState("");
  const rows = BALLOT.map((id) => chores.find((chore) => chore.id === id)).filter((chore) => chore != null);

  function send(next: "approve" | "changes") {
    if (next === "changes" && !voteComment.trim()) {
      setError("add a comment about what to change");
      setChoice("changes");
      return;
    }
    setError("");
    submitVote(next, voteComment);
  }

  return (
    <div className="vote-page">
      <Back to="/schedule" label="back to schedule" />
      <header className="page-head">
        <div>
          <h1 className="display small">vote on schedule.</h1>
          <p className="script">review the proposed chore schedule for {DEMO_WEEK}.</p>
        </div>
        {scheduleFinalized ? <span className="tape-label">pending vote</span> : null}
      </header>

      <div className="vote-layout">
        <article className="card torn">
          <Disc className="disc-pin" size={48} />
          <ul className="ballot">
            {rows.map((chore) => (
              <li key={chore.id}>
                <span className="box" aria-hidden />
                <span>{chore.name}</span>
                <PersonPill id={chore.assigneeId} />
              </li>
            ))}
          </ul>
          <Star className="float-star" size={22} fill="#ffe08a" />
        </article>

        <article className="card">
          <h2>your vote</h2>
          <div className="choice-row only-desktop">
            <label className={cx("choice", choice === "approve" && "on")}>
              <input type="radio" name="vote" checked={choice === "approve"} onChange={() => setChoice("approve")} />
              looks good!
            </label>
            <label className={cx("choice", choice === "changes" && "on")}>
              <input type="radio" name="vote" checked={choice === "changes"} onChange={() => setChoice("changes")} />
              needs changes
            </label>
          </div>
          <div className="thumb-row only-mobile">
            <button type="button" className={cx("thumb", choice === "approve" && "on")} onClick={() => setChoice("approve")}>approve</button>
            <button type="button" className={cx("thumb", choice === "changes" && "on")} onClick={() => setChoice("changes")}>request changes</button>
          </div>
          <label className="field">
            <span>comments (optional)</span>
            <textarea
              maxLength={128}
              value={voteComment}
              onChange={(event) => setVoteComment(event.target.value)}
              placeholder="can we rotate the vacuum next week? otherwise looks good!"
            />
            <small className="count">{voteComment.length} / 128</small>
          </label>
          {error ? <p className="form-error">{error}</p> : null}
          {yourVote ? <p className="quiet">you voted: {yourVote === "approve" ? "looks good" : "needs changes"}. you can send an update.</p> : null}
          <button type="button" className="btn btn-dark" disabled={!choice} onClick={() => choice && send(choice)}>submit vote</button>
        </article>
        <Bunny className="vote-bunny only-desktop" size={70} accessory="headphones" />
      </div>
    </div>
  );
}
