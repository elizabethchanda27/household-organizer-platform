import { Decor } from "../components/Decor";
import { Bunny, Star } from "../components/illustrations";
import { IconCard } from "../components/icons";
import { useHousehold } from "../store";
import type { Expense } from "../types";
import { cx, money, prettyDate, splitAmount, thisMonth } from "../utils";

const icons: Record<Expense["icon"], string> = {
  rent: "⌂",
  electric: "⚡",
  wifi: "⌁",
  water: "◕",
  groceries: "✎",
  other: "•",
};

export function ExpensesPage() {
  const {
    expenses, roommates, expenseView, setExpenseView, expenseMobile, setExpenseMobile,
    toggleShare, settleRoommate, openModal, currentUserId,
  } = useHousehold();
  const month = thisMonth();
  const january = expenses.filter((expense) => expense.month === month);
  const visible = expenseView === "current"
    ? january
    : expenseView === "upcoming"
      ? expenses.filter((expense) => expense.status !== "paid")
      : expenses.filter((expense) => expense.status === "paid");
  const total = january.reduce((sum, expense) => sum + expense.amount, 0);
  const portions = splitAmount(total, roommates.length);
  const yourShare = portions[roommates.findIndex((roommate) => roommate.id === currentUserId)] ?? 0;

  return (
    <div className="expenses-page">
      <header className="page-head">
        <div>
          <h1 className="display small">expense tracker</h1>
          <p className="script">split household costs and keep track of due dates.</p>
        </div>
        <button type="button" className="btn btn-dark" onClick={() => openModal({ type: "expense" })}>+ add expense</button>
      </header>

      <div className="tabs only-desktop" role="tablist">
        {(["current", "upcoming", "history"] as const).map((tab) => (
          <button key={tab} type="button" className={cx(expenseView === tab && "on")} onClick={() => setExpenseView(tab)}>{tab}</button>
        ))}
      </div>
      <div className="tabs only-mobile" role="tablist">
        {(["overview", "calendar"] as const).map((tab) => (
          <button key={tab} type="button" className={cx(expenseMobile === tab && "on")} onClick={() => setExpenseMobile(tab)}>{tab}</button>
        ))}
      </div>

      <div className={cx("exp-overview", expenseMobile === "calendar" && "hide-mobile")}>
        <article className="card table-card only-desktop">
          <table className="exp-table">
            <thead>
              <tr><th /><th>expense</th><th>amount</th><th>split</th><th>due date</th><th>status</th></tr>
            </thead>
            <tbody>
              {visible.map((expense) => (
                <tr key={expense.id}>
                  <td><CheckShare expense={expense} roommateId={currentUserId} onToggle={() => toggleShare(expense.id, currentUserId)} /></td>
                  <td>{expense.name}</td>
                  <td>{money(expense.amount)}</td>
                  <td>{roommates.length}-way</td>
                  <td>{prettyDate(expense.due)}</td>
                  <td>
                    <button type="button" className={cx("status", statusTone(expense.status))} onClick={() => toggleShare(expense.id, currentUserId)}>
                      {expense.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {visible.length === 0 ? <p className="quiet pad">nothing in {expenseView}.</p> : null}
        </article>

        <div className="exp-summary only-desktop">
          <article className="card">
            <p>this month</p>
            <strong>total: {money(total)}</strong>
          </article>
          <article className="card">
            <p>your share</p>
            <strong>{money(yourShare)}</strong>
          </article>
          <div className="receipt-doodle" aria-hidden>
            <span /><span /><span />
          </div>
        </div>

        <article className="card mobile-total only-mobile">
          <p>total (household)</p>
          <strong>{money(total)}</strong>
          <p>your share {money(yourShare)}</p>
          <Bunny size={54} className="bill-bunny" />
          <IconCard />
        </article>
        <div className="filters only-mobile">
          {(["current", "upcoming", "history"] as const).map((tab) => (
            <button key={tab} type="button" className={cx("chip", expenseView === tab && "on")} onClick={() => setExpenseView(tab)}>{tab}</button>
          ))}
        </div>
        <div className="mobile-bills only-mobile">
          {visible.map((expense) => (
            <button type="button" key={expense.id} className="bill-row" onClick={() => toggleShare(expense.id, currentUserId)}>
              <span className="bill-ico">{icons[expense.icon]}</span>
              <span className="bill-copy">
                <span>{expense.name}</span>
                <small>{prettyDate(expense.due)} · {roommates.length}-way</small>
              </span>
              <b>{money(expense.amount)}</b>
              <em className={cx("status", statusTone(expense.status))}>{expense.status === "paid" ? "paid" : expense.status}</em>
            </button>
          ))}
          {visible.length === 0 ? <p className="quiet">nothing in {expenseView}.</p> : null}
        </div>

        {(expenseView === "current" || expenseMobile === "overview") && (
          <article className="card breakdown">
            <h2>payment breakdown</h2>
            {roommates.map((roommate, index) => {
              const portion = portions[index] ?? 0;
              const paid = january.every((expense) => expense.sharesPaid[roommate.id]);
              return (
                <button
                  type="button"
                  key={roommate.id}
                  className="share-row"
                  disabled={roommate.id !== currentUserId}
                  title={roommate.id === currentUserId ? "mark all your shares this month" : "only they can mark their share"}
                  onClick={() => settleRoommate(roommate.id)}
                >
                  <i className={roommate.color} />
                  <span>{roommate.name}</span>
                  <span className="share-track"><span style={{ width: `${100 / roommates.length}%` }} className={roommate.color} /></span>
                  <b>{money(portion)}</b>
                  <em className={cx("check tiny-check", paid && "on")}>{paid ? "✓" : ""}</em>
                </button>
              );
            })}
          </article>
        )}
      </div>

      <section className={cx("calendar-panel", expenseView !== "upcoming" && "only-mobile", expenseMobile !== "calendar" && expenseView !== "upcoming" && "hide")}>
        <MonthCalendar />
      </section>
    </div>
  );
}

function CheckShare({ expense, roommateId, onToggle }: { expense: Expense; roommateId: string; onToggle: () => void }) {
  const paid = Boolean(expense.sharesPaid[roommateId]);
  return (
    <button type="button" className={cx("check", paid && "on")} aria-label={`Your share of ${expense.name}`} aria-pressed={paid} onClick={onToggle}>
      {paid ? "✓" : ""}
    </button>
  );
}

function statusTone(status: string) {
  if (status === "paid") return "ok";
  if (status === "due soon") return "soon";
  return "pending";
}

function MonthCalendar() {
  const { expenses, updateExpense } = useHousehold();
  const [yearText, monthText] = thisMonth().split("-");
  const year = Number(yearText);
  const month = Number(monthText) - 1;
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const marks = expenses.filter((expense) => expense.due.startsWith(thisMonth()));
  const cells = [...Array.from({ length: first }, () => 0), ...Array.from({ length: days }, (_, index) => index + 1)];

  return (
    <div className="cal-layout">
      <article className="card">
        <h2>{new Date(year, month, 1).toLocaleString("en-US", { month: "long", year: "numeric" }).toLowerCase()}</h2>
        <div className="cal-week"><span>sun</span><span>mon</span><span>tue</span><span>wed</span><span>thu</span><span>fri</span><span>sat</span></div>
        <div className="cal-grid">
          {cells.map((day, index) => {
            const due = marks.filter((expense) => Number(expense.due.slice(-2)) === day);
            return (
              <div key={`${day}-${index}`} className={cx("cal-day", day === 0 && "empty", due.length > 0 && "mark")}>
                {day || ""}
                {due[0] ? <i className={statusTone(due[0].status)} /> : null}
              </div>
            );
          })}
        </div>
      </article>
      <article className="card">
        <h2>important dates</h2>
        {marks.map((expense) => (
          <div key={expense.id} className="date-line">
            <input
              type="date"
              value={expense.due}
              aria-label={`${expense.name} date`}
              onChange={(event) => updateExpense(expense.id, { due: event.target.value })}
            />
            <span>{expense.name}</span>
            <select
              className={cx("status", statusTone(expense.status))}
              value={expense.status}
              aria-label={`${expense.name} status`}
              onChange={(event) => updateExpense(expense.id, { status: event.target.value as Expense["status"] })}
            >
              <option value="paid">paid</option>
              <option value="due soon">due soon</option>
              <option value="pending">pending</option>
            </select>
          </div>
        ))}
        <Decor id="expenses-star" className="star-slot">
          <Star className="float-star" size={18} fill="#ffe08a" />
        </Decor>
      </article>
    </div>
  );
}
