import { Star } from "../components/illustrations";
import { RoommateCard } from "../components/ui";
import { useHousehold } from "../store";
import { prettyRange } from "../utils";

export function RoommatesPage() {
  const { roommates, householdName, setHouseholdName, openModal, showToast, signOut, vacations, inviteCode } = useHousehold();
  const awayLabel = (id: string) => {
    const trip = vacations[id];
    return trip?.enabled ? `away · ${prettyRange(trip.from, trip.to)}` : "home";
  };

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteCode);
    } catch {
      /* ignore */
    }
    showToast(`invite code ${inviteCode} copied`);
  }


  return (
    <div className="roommates-page">
      <header className="page-head">
        <div>
          <h1 className="display small">our household <Star size={28} fill="#ffe08a" /></h1>
          <p className="script">manage your group, roles, and preferences.</p>
        </div>
        <button type="button" className="btn btn-dark" onClick={() => openModal({ type: "invite" })}>+ invite</button>
      </header>
      <div className="room-grid">
        {roommates.map((roommate) => (
          <RoommateCard
            key={roommate.id}
            roommate={roommate}
            extra={<small>{roommate.duties}</small>}
            badge={{ away: Boolean(vacations[roommate.id]?.enabled), label: awayLabel(roommate.id) }}
          />
        ))}
      </div>
      <article className="card settings-card">
        <h2 className="card-title">household settings</h2>
        <label className="set-row">
          <span>group name</span>
          <input value={householdName} onChange={(event) => setHouseholdName(event.target.value)} aria-label="Group name" />
        </label>
        <button type="button" className="set-row" onClick={() => openModal({ type: "icon" })}>
          <span>your profile icon</span>
          <b>change →</b>
        </button>
        <button type="button" className="set-row" onClick={() => openModal({ type: "roles" })}>
          <span>member roles</span>
          <b>manage permissions →</b>
        </button>
        <button type="button" className="set-row" onClick={copyInvite}>
          <span>invite link</span>
          <b>copy link →</b>
        </button>
       <button type="button" className="set-row" onClick={copyInvite}>
          <span>invite code: {inviteCode}</span>
          <b>copy code →</b>
        </button>
        <button type="button" className="set-row" onClick={signOut}>
          <span>account</span>
          <b>sign out →</b>
        </button>
      </article>
    </div>
  );
}
