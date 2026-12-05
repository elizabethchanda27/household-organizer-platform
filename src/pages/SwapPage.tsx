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
  const others = chores.filter((chore) => chore.assigneeId !== currentUserId && chore.assigneeId !== "collaborative");
  const initialGive = mine.some((chore) => chore.id === requested) ? requested! : mine[0]?.id ?? "";
  const initialTake = others.some((chore) => chore.id === requested) ? requested! : others[0]?.id ?? "";
  const [giveId, setGiveId] = useState(initialGive);
  const [takeId, setTakeId] = useState(initialTake);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const give = chores.find((chore) => chore.id === giveId);
  const take = chores.find((chore) => chore.id === takeId);

  const recipient = take && take.assigneeId !== "collaborative" && take.assigneeId !== currentUserId
    ? roommates.find((roommate) => roommate.id === take.assigneeId)
    : undefined;


  return (
    <div className="swap-page">
      <HistoryBack />
      <h1 className="display small">switch request.</h1>
      <article className="card swap-create">
        <div className="swap-pair">
          <label>
            <span className="pill blue">you give</span>
            <select value={giveId} onChange={(event) => setGiveId(event.target.value)}>
              {mine.map((chore) => <option key={chore.id} value={chore.id}>{chore.name}</option>)}
            </select>
            {give ? <small>{give.minutes} min · +{give.score} pts</small> : null}
          </label>
          <span className="swap-arrows" aria-hidden>⇄</span>
          <label>
            <span className="pill pink">you take</span>
            <select value={takeId} onChange={(event) => setTakeId(event.target.value)}>
              {others.map((chore) => <option key={chore.id} value={chore.id}>{chore.name}</option>)}
            </select>
            {take ? <small>{take.minutes} min · +{take.score} pts</small> : null}
          </label>
        </div>
        <label className="field">
          <span>add a message (optional)</span>
          <textarea maxLength={120} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="can we switch this week? i have a busy lab on thurs!" />
          <small className="count">{message.length} / 120</small>
        </label>
        <p className="label-strong">who approves</p>
        {recipient ? (
          <div className="room-grid">
            <RoommateCard roommate={recipient} selected extra={<small>only {recipient.name} can approve</small>} />
          </div>
        ) : (
          <p className="quiet">pick a chore a roommate is doing for "you take" — they'll be the one to approve.</p>
        )}
        
        {error ? <p className="form-error">{error}</p> : null}
        <button
          type="button"
          className="btn btn-dark block"
          onClick={async () => {
            if (!giveId) {
              setError("you don't have a chore to give yet");
              return;
            }
            if (!takeId || giveId === takeId) {
              setError("pick a roommate's chore to take");
              return;
            }
            if (!recipient) {
              setError("pick a chore that a roommate is doing");
              return;
            }
            const id = await createSwap({
              fromId: currentUserId,
              toId: recipient.id,
              giveChoreId: giveId,
              takeChoreId: takeId,
              message,
              approverIds: [recipient.id],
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
  const { swaps, roommates, setApproval, declineSwap, currentUserId } = useHousehold();
  const swap = swaps.find((item) => item.id === swapId);
  const from = roommates.find((roommate) => roommate.id === swap?.fromId);
  const to = roommates.find((roommate) => roommate.id === swap?.toId);
  const approved = useMemo(() => swap?.approvals.filter((approval) => approval.status === "approved").length ?? 0, [swap]);
  if (!swap || !from || !to) return null;
  const isRecipient = swap.toId === currentUserId;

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
                disabled={swap.status !== "pending" || approval.roommateId !== currentUserId}
                extra={<small>{approval.status}</small>}
                onClick={() => {
                  if (approval.roommateId === currentUserId) setApproval(swap.id, currentUserId);
                }}
              />
            );
          })}
        </div>
        {swap.status === "pending" ? (
          <>
            <div className="row-actions">
              <button type="button" className="btn btn-dark" disabled={!isRecipient} onClick={() => setApproval(swap.id, currentUserId)}>approve</button>
              <button type="button" className="btn" disabled={!isRecipient} onClick={() => declineSwap(swap.id)}>decline</button>
            </div>
            <p className="quiet">
              {isRecipient ? "approve to switch these chores." : `waiting for ${to.name} to approve.`}
            </p>
          </>
        ) : <p className="quiet">this request is closed.</p>}
      </article>
    </div>
  );
}
