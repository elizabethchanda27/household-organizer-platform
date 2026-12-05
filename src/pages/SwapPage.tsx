import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Bunny, Star } from "../components/illustrations";
import { RoommateCard } from "../components/ui";
import { useHousehold } from "../store";
import { cx } from "../utils";

function HistoryBack() {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      className="back"
      onClick={() => {
        const index = window.history.state?.idx;
        if (typeof index === "number" && index > 0) navigate(-1);
        else navigate("/chores");
      }}
    >
      ← back
    </button>
  );
}

export function SwapPage() {
  const { id } = useParams();
  const swap = useHousehold().swaps.find((item) => item.id === id);
  if (id && swap) return <Review swapId={swap.id} />;
  if (id && !swap) {
    return (
      <div className="swap-page">
        <HistoryBack />
        <article className="card"><p>that swap request isn't here. <Link to="/swap">start a new one</Link></p></article>
      </div>
    );
  }
  return <Create />;
}

function Create() {
  const { chores, roommates, currentUserId, createSwap } = useHousehold();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const requested = params.get("chore");
  const mine = chores.filter((chore) => chore.assigneeId === currentUserId);
  const others = chores.filter((chore) => chore.assigneeId !== currentUserId);
  const initialGive = mine.some((chore) => chore.id === requested) ? requested! : mine[0]?.id ?? chores[0]?.id ?? "";
  const initialTake = others.some((chore) => chore.id === requested) ? requested! : others[0]?.id ?? "";
  const [giveId, setGiveId] = useState(initialGive);
  const [takeId, setTakeId] = useState(initialTake);
  const [message, setMessage] = useState("");
  const [approvers, setApprovers] = useState<string[]>(roommates.filter((roommate) => roommate.id !== currentUserId).map((roommate) => roommate.id));
  const [error, setError] = useState("");
  const give = chores.find((chore) => chore.id === giveId);
  const take = chores.find((chore) => chore.id === takeId);

  function toggle(id: string) {
    setApprovers((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <div className="swap-page">
      <HistoryBack />
      <h1 className="display small">switch request.</h1>
      <article className="card swap-create">
        <div className="swap-pair">
          <label>
            <span className="pill blue">you give</span>
            <select value={giveId} onChange={(event) => setGiveId(event.target.value)}>
              {chores.map((chore) => <option key={chore.id} value={chore.id}>{chore.name}</option>)}
            </select>
            {give ? <small>{give.minutes} min · +{give.score} pts</small> : null}
          </label>
          <span className="swap-arrows" aria-hidden>⇄</span>
          <label>
            <span className="pill pink">you take</span>
            <select value={takeId} onChange={(event) => setTakeId(event.target.value)}>
              {chores.map((chore) => <option key={chore.id} value={chore.id}>{chore.name}</option>)}
            </select>
            {take ? <small>{take.minutes} min · +{take.score} pts</small> : null}
          </label>
        </div>
        <label className="field">
          <span>add a message (optional)</span>
          <textarea maxLength={120} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="can we switch this week? i have a busy lab on thurs!" />
          <small className="count">{message.length} / 120</small>
        </label>
        <p className="label-strong">request approval from roommates</p>
        <div className="room-grid">
          {roommates.filter((roommate) => roommate.id !== currentUserId).map((roommate) => (
            <RoommateCard
              key={roommate.id}
              roommate={roommate}
              selected={approvers.includes(roommate.id)}
              onClick={() => toggle(roommate.id)}
            />
          ))}
        </div>
        {error ? <p className="form-error">{error}</p> : null}
        <button
          type="button"
          className="btn btn-dark block"
          onClick={async () => {
            if (!giveId || !takeId || giveId === takeId) {
              setError("pick two different chores");
              return;
            }
            if (approvers.length === 0) {
              setError("pick at least one roommate to approve");
              return;
            }
            const takeHolder = chores.find((chore) => chore.id === takeId);
            const partner = takeHolder && takeHolder.assigneeId !== "collaborative" && takeHolder.assigneeId !== currentUserId
              ? takeHolder.assigneeId
              : roommates.find((roommate) => roommate.id !== currentUserId)?.id ?? currentUserId;
            const id = await createSwap({
              fromId: currentUserId,
              toId: partner,
              giveChoreId: giveId,
              takeChoreId: takeId,
              message,
              approverIds: approvers,
            });
            if (id) navigate(`/swap/${id}`);
          }}
        >
          send switch request
        </button>
      </article>
    </div>
  );
}

function Review({ swapId }: { swapId: string }) {
  const { swaps, roommates, setApproval, declineSwap } = useHousehold();
  const swap = swaps.find((item) => item.id === swapId);
  const from = roommates.find((roommate) => roommate.id === swap?.fromId);
  const to = roommates.find((roommate) => roommate.id === swap?.toId);
  const approved = useMemo(() => swap?.approvals.filter((approval) => approval.status === "approved").length ?? 0, [swap]);
  if (!swap || !from || !to) return null;

  return (
    <div className="swap-page">
      <HistoryBack />
      <h1 className="display small">chore swap request</h1>
      <Star className="float-star" size={26} />
      <div className="review-grid">
        <article className={cx("card swap-side", "give")}>
          <Bunny size={72} accessory={from.accessory} />
          <h2>{from.name}</h2>
          <p className="quiet">current</p>
          <p><b>give:</b> {swap.giveName}</p>
          <p className="quiet">({swap.giveMeta})</p>
        </article>
        <div className="swap-arrows big" aria-hidden>⇄</div>
        <article className="card swap-side take">
          <Bunny size={72} accessory={to.accessory} />
          <h2>{to.name}</h2>
          <p className="quiet">requesting</p>
          <p><b>take:</b> {swap.takeName}</p>
          <p className="quiet">({swap.takeMeta})</p>
        </article>
      </div>
      {swap.message ? <p className="swap-message">“{swap.message}”</p> : null}
      <article className="card">
        <h2>
          {swap.status === "pending" && `waiting for approval (${approved}/${swap.approvals.length})`}
          {swap.status === "approved" && "everyone agreed"}
          {swap.status === "declined" && "this request was declined"}
        </h2>
        <div className="room-grid">
          {swap.approvals.map((approval) => {
            const roommate = roommates.find((item) => item.id === approval.roommateId);
            if (!roommate) return null;
            return (
              <RoommateCard
                key={approval.roommateId}
                roommate={roommate}
                selected={approval.status === "approved"}
                disabled={swap.status !== "pending"}
                extra={<small>{approval.status}</small>}
                onClick={() => setApproval(swap.id, approval.roommateId)}
              />
            );
          })}
        </div>
        {swap.status === "pending" ? (
          <>
            <div className="row-actions">
              <button type="button" className="btn btn-dark" onClick={() => {
                const next = swap.approvals.find((approval) => approval.status === "pending");
                if (next) setApproval(swap.id, next.roommateId);
              }}>approve</button>
              <button type="button" className="btn" onClick={() => declineSwap(swap.id)}>decline</button>
            </div>
            <p className="quiet">tap a roommate to record their decision. the chores switch when everyone agrees.</p>
          </>
        ) : <p className="quiet">this request is closed.</p>}
      </article>
    </div>
  );
}
