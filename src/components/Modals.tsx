import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { downloadCalendar, openAppleCalendar, openGoogleCalendar, openOutlookCalendar } from "../calendar";
import { useHousehold } from "../store";
import type { Chore, Expense, StockStatus } from "../types";
import { ThemeSwitch } from "./Layout";
import { profileIcons } from "../profileIcons";
import { STICKER_LIMIT } from "../stickerCatalog";
import { cabinetStickers, stickerLabel } from "../stickers";
import { Bunny } from "./illustrations";
import { Field, Modal } from "./ui";
import { cx, todayIso } from "../utils";

export function Modals() {
  const household = useHousehold();
  const { modal, closeModal } = household;
  if (!modal) return null;

  const title = {
    chore: "add a chore",
    invite: "invite a roommate",
    expense: "add an expense",
    item: "add a supply",
    restock: "request a restock",
    roles: "member roles",
    plus: "add something",
    settings: "settings",
    calendar: "sync to a calendar",
    icon: "choose a profile icon",
    stickers: "sticker cabinet",
  }[modal.type];

  return (
    <Modal title={title} onClose={closeModal}>
      {modal.type === "chore" ? <ChoreForm /> : null}
      {modal.type === "invite" ? <InviteForm /> : null}
      {modal.type === "expense" ? <ExpenseForm /> : null}
      {modal.type === "item" ? <ItemForm /> : null}
      {modal.type === "restock" ? <RestockForm itemId={modal.itemId} /> : null}
      {modal.type === "roles" ? <RolesForm /> : null}
      {modal.type === "plus" ? <PlusSheet /> : null}
      {modal.type === "settings" ? <SettingsSheet /> : null}
      {modal.type === "calendar" ? <CalendarSyncSheet /> : null}
      {modal.type === "icon" ? <IconForm /> : null}
      {modal.type === "stickers" ? <StickerForm /> : null}
    </Modal>
  );
}

function ChoreForm() {
  const { addChore, roommates } = useHousehold();
  const [name, setName] = useState("");
  const [difficulty, setDifficulty] = useState<Chore["difficulty"]>(2);
  const [minutes, setMinutes] = useState(15);
  const [score, setScore] = useState(10);
  const [type, setType] = useState<Chore["type"]>("individual");
  const [assigneeId, setAssigneeId] = useState(roommates[0]?.id ?? "");
  const [frequency, setFrequency] = useState("weekly");
  const [category, setCategory] = useState<Chore["category"]>("cleaning");
  const [error, setError] = useState("");

  return (
    <form
      className="stack-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("give the chore a name");
          return;
        }
        addChore({
          name: name.trim(),
          difficulty,
          minutes: Number(minutes) || 10,
          score: Number(score) || 5,
          type,
          category,
          assigneeId: type === "collaborative" ? "collaborative" : assigneeId,
          frequency,
        });
      }}
    >
      <Field label="chore">
        <input value={name} onChange={(event) => setName(event.target.value)} placeholder="wipe the counters" />
      </Field>
      <div className="form-grid">
        <Field label="difficulty">
          <select value={difficulty} onChange={(event) => setDifficulty(Number(event.target.value) as Chore["difficulty"])}>
            <option value={1}>easy</option>
            <option value={2}>medium</option>
            <option value={3}>hard</option>
          </select>
        </Field>
        <Field label="minutes">
          <input type="number" min={1} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} />
        </Field>
        <Field label="score">
          <input type="number" min={1} value={score} onChange={(event) => setScore(Number(event.target.value))} />
        </Field>
        <Field label="type">
          <select value={type} onChange={(event) => setType(event.target.value as Chore["type"])}>
            <option value="individual">individual</option>
            <option value="collaborative">collaborative</option>
          </select>
        </Field>
      </div>
      {type === "individual" ? (
        <Field label="assigned to">
          <select value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)}>
            {roommates.map((roommate) => (
              <option key={roommate.id} value={roommate.id}>{roommate.name}</option>
            ))}
          </select>
        </Field>
      ) : null}
      <div className="form-grid">
        <Field label="resets">
          <select value={frequency} onChange={(event) => setFrequency(event.target.value)}>
            <option value="daily">daily</option>
            <option value="weekly">weekly</option>
            <option value="2× / week">2× / week</option>
            <option value="biweekly">biweekly</option>
            <option value="monthly">monthly</option>
          </select>
        </Field>
        <Field label="category">
          <select value={category} onChange={(event) => setCategory(event.target.value as Chore["category"])}>
            <option value="cleaning">cleaning</option>
            <option value="kitchen">kitchen</option>
            <option value="laundry">laundry</option>
            <option value="supplies">supplies</option>
            <option value="maintenance">maintenance</option>
            <option value="shared">shared</option>
            <option value="other">other</option>
          </select>
        </Field>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn btn-dark" type="submit">add chore</button>
    </form>
  );
}

function InviteForm() {
  const { addRoommate, inviteCode } = useHousehold();
  return (
    <div className="stack-form">
      <p className="quiet">roommates join by signing up and entering this invite code:</p>
      <Field label="invite code"><input value={inviteCode} readOnly onFocus={(event) => event.target.select()} /></Field>
      <button className="btn btn-dark" type="button" onClick={() => addRoommate({ name: "", duties: "", color: "pink" })}>copy invite code</button>
    </div>
  );
}

function ExpenseForm() {
  const { addExpense } = useHousehold();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("20");
  const [due, setDue] = useState(todayIso);
  const [icon, setIcon] = useState<Expense["icon"]>("other");
  const [error, setError] = useState("");

  return (
    <form
      className="stack-form"
      onSubmit={(event) => {
        event.preventDefault();
        const value = Number(amount);
        if (!name.trim() || !value) {
          setError("add a name and an amount");
          return;
        }
        addExpense({ name, amount: value, due, icon });
      }}
    >
      <Field label="expense"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="groceries" /></Field>
      <div className="form-grid">
        <Field label="amount"><input type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} /></Field>
        <Field label="due date"><input type="date" value={due} onChange={(event) => setDue(event.target.value)} /></Field>
      </div>
      <Field label="category">
        <select value={icon} onChange={(event) => setIcon(event.target.value as Expense["icon"])}>
          <option value="rent">rent</option>
          <option value="electric">electric</option>
          <option value="wifi">wifi</option>
          <option value="water">water</option>
          <option value="groceries">groceries</option>
          <option value="other">other</option>
        </select>
      </Field>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn btn-dark" type="submit">add expense</button>
    </form>
  );
}

function ItemForm() {
  const { addItem } = useHousehold();
  const [name, setName] = useState("");
  const [stockLabel, setStockLabel] = useState("1 left");
  const [status, setStatus] = useState<StockStatus>("low stock");
  const [error, setError] = useState("");

  return (
    <form
      className="stack-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError("name the supply");
          return;
        }
        addItem({ name, stockLabel, status });
      }}
    >
      <Field label="item"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="sponges" /></Field>
      <div className="form-grid">
        <Field label="stock"><input value={stockLabel} onChange={(event) => setStockLabel(event.target.value)} /></Field>
        <Field label="status">
          <select value={status} onChange={(event) => setStatus(event.target.value as StockStatus)}>
            <option value="ok">ok</option>
            <option value="low stock">low stock</option>
            <option value="need restock">need restock</option>
          </select>
        </Field>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
      <button className="btn btn-dark" type="submit">add item</button>
    </form>
  );
}

function RestockForm({ itemId }: { itemId?: string }) {
  const { inventory, requestRestock, undoRestock } = useHousehold();
  const low = inventory.filter((item) => item.status !== "ok" && item.status !== "good");
  const focused = itemId ? inventory.filter((item) => item.id === itemId) : low;

  return (
    <div className="stack-form">
      <p className="quiet">ping the house to restock a shared supply.</p>
      {focused.map((item) => (
        <button key={item.id} type="button" className="btn block" onClick={() => item.requested ? undoRestock(item.id) : requestRestock(item.id)}>
          {item.requested ? `undo ${item.name}` : `request ${item.name}`}
        </button>
      ))}
      {focused.length === 0 ? <p>everything is stocked.</p> : null}
    </div>
  );
}

function RolesForm() {
  const { roommates, roles, setRole, closeModal } = useHousehold();
  return (
    <div className="stack-form">
      {roommates.map((roommate) => (
        <label className="role-row" key={roommate.id}>
          <span>{roommate.name}{roommate.isYou ? " (you)" : ""}</span>
          <select value={roles[roommate.id] ?? "member"} onChange={(event) => setRole(roommate.id, event.target.value as "admin" | "member")}>
            <option value="admin">admin</option>
            <option value="member">member</option>
          </select>
        </label>
      ))}
      <button type="button" className="btn btn-dark" onClick={closeModal}>done</button>
    </div>
  );
}

function CalendarSyncSheet() {
  const household = useHousehold();
  const { closeModal, showToast } = household;

  function google() {
    const count = openGoogleCalendar(household);
    showToast(count > 0 ? "opened google calendar. press save to add it." : count === 0 ? "nothing open to sync yet" : "allow popups, then try again");
    if (count > 0) closeModal();
  }

  function apple() {
    const count = openAppleCalendar(household);
    showToast(count > 0 ? "opened apple calendar." : count === 0 ? "nothing open to sync yet" : "allow popups, then try again");
    if (count > 0) closeModal();
  }

  function outlook() {
    const count = openOutlookCalendar(household);
    showToast(count > 0 ? "opened outlook. press save to add it." : count === 0 ? "nothing open to sync yet" : "allow popups, then try again");
    if (count > 0) closeModal();
  }

  function file() {
    const count = downloadCalendar(household);
    showToast(count > 0 ? "downloaded roominate.ics" : "nothing open to sync yet");
    if (count > 0) closeModal();
  }

  return (
    <div className="stack-form">
      <p className="quiet">open chores and unpaid bills for this cycle.</p>
      <button type="button" className="btn btn-blue block" onClick={google}>google calendar</button>
      <button type="button" className="btn btn-pink block" onClick={apple}>apple calendar</button>
      <button type="button" className="btn btn-yellow block" onClick={outlook}>outlook</button>
      <button type="button" className="btn btn-green block" onClick={file}>download calendar file</button>
    </div>
  );
}

function PlusSheet() {
  const { openModal, closeModal } = useHousehold();
  const navigate = useNavigate();
  const go = (type: "chore" | "invite" | "expense" | "item") => openModal({ type });
  return (
    <div className="stack-form">
      <button type="button" className="btn btn-blue" onClick={() => go("chore")}>add chore</button>
      <button type="button" className="btn btn-pink" onClick={() => go("invite")}>invite roommate</button>
      <button type="button" className="btn btn-yellow" onClick={() => go("expense")}>add expense</button>
      <button type="button" className="btn btn-green" onClick={() => go("item")}>add supply</button>
      <button type="button" className="btn btn-purple" onClick={() => { closeModal(); navigate("/swap"); }}>request a chore switch</button>
    </div>
  );
}

function IconForm() {
  const { roommates, currentUserId, setProfileIcon } = useHousehold();
  const current = roommates.find((roommate) => roommate.id === currentUserId)?.accessory ?? "none";
  return (
    <div className="stack-form">
      <p className="quiet">the bunny is the default. everyone in the house sees the one you pick.</p>
      <div className="icon-picker">
        <button type="button" className={cx(current === "none" && "on")} onClick={() => setProfileIcon("none")} aria-label="default bunny">
          <Bunny size={56} />
        </button>
        {profileIcons.map((icon) => (
          <button
            key={icon.id}
            type="button"
            className={cx(current === icon.id && "on")}
            onClick={() => setProfileIcon(icon.id)}
            aria-label={icon.id.replace(/-/g, " ")}
          >
            <img src={icon.url} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}

function StickerForm() {
  const { stickers, setStickers, showToast } = useHousehold();
  const chosen = new Set(stickers);

  function toggle(id: string) {
    if (chosen.has(id)) {
      setStickers(stickers.filter((sticker) => sticker !== id));
      return;
    }
    if (stickers.length >= STICKER_LIMIT) {
      showToast(`the cabinet fits ${STICKER_LIMIT} stickers`);
      return;
    }
    setStickers([...stickers, id]);
  }

  return (
    <div className="stack-form">
      <p className="quiet">pick the ones you want in the sidebar. they stay on every page, just for you.</p>
      <div className="icon-picker">
        {cabinetStickers.map((sticker) => (
          <button
            key={sticker.id}
            type="button"
            className={cx(chosen.has(sticker.id) && "on")}
            onClick={() => toggle(sticker.id)}
            aria-label={stickerLabel(sticker.id)}
            aria-pressed={chosen.has(sticker.id)}
          >
            <img src={sticker.url} alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}

function SettingsSheet() {
  const { signOut, closeModal } = useHousehold();
  const navigate = useNavigate();
  const jump = (path: string) => {
    closeModal();
    navigate(path);
  };
  return (
    <div className="stack-form">
      <div className="theme-row">
        <span>dark mode</span>
        <ThemeSwitch />
      </div>
      <button type="button" className="btn" onClick={() => jump("/schedule")}>chore reset & schedule</button>
      <button type="button" className="btn" onClick={() => jump("/schedule/vote")}>vote on the schedule</button>
      <button type="button" className="btn" onClick={() => jump("/schedule/vacation")}>vacation mode</button>
      <button type="button" className="btn" onClick={() => jump("/schedule/integrations")}>calendar & to-do</button>
      <button type="button" className="btn" onClick={() => jump("/wrapped")}>roommate wrapped</button>
      <button type="button" className="btn btn-ghost" onClick={signOut}>reset sample data</button>
    </div>
  );
}
