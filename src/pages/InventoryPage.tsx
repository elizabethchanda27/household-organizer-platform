import { Decor } from "../components/Decor";
import { Star } from "../components/illustrations";
import { useHousehold } from "../store";
import type { InventoryItem } from "../types";
import { cx } from "../utils";

export function InventoryPage() {
  const { inventory, inventoryFilter, setInventoryFilter, requestRestock, undoRestock, markRestocked, openModal } = useHousehold();
  const lowCount = inventory.filter((item) => item.status !== "ok" && item.status !== "good").length;
  const restockCount = inventory.filter((item) => item.status === "need restock").length;
  const visible = inventory.filter((item) => {
    if (inventoryFilter === "low") return item.status !== "ok" && item.status !== "good";
    if (inventoryFilter === "restock") return item.status === "need restock";
    return true;
  });

  return (
    <div className="inventory-page">
      <header className="page-head">
        <div>
          <h1 className="display small">household inventory</h1>
          <p className="script">track shared supplies and request restocks.</p>
        </div>
        <button type="button" className="btn btn-dark" onClick={() => openModal({ type: "item" })}>+ add item</button>
      </header>

      <div className="filters only-desktop">
        <button type="button" className={cx("chip", inventoryFilter === "all" && "on")} onClick={() => setInventoryFilter("all")}>all</button>
        <button type="button" className={cx("chip pink", inventoryFilter === "low" && "on")} onClick={() => setInventoryFilter("low")}>low stock ({lowCount})</button>
        <button type="button" className={cx("chip yellow", inventoryFilter === "restock" && "on")} onClick={() => setInventoryFilter("restock")}>need restock ({restockCount})</button>
      </div>

      <article className="card table-card only-desktop">
        <table className="inv-table">
          <thead>
            <tr><th>item</th><th>stock</th><th>status</th><th>last restocked</th><th /></tr>
          </thead>
          <tbody>
            {visible.map((item) => (
              <tr key={item.id}>
                <td><span className="item-ico" aria-hidden>{glyph(item.name)}</span> {item.name}</td>
                <td>{item.stockLabel}</td>
                <td><span className={cx("status", stockTone(item))}>{item.status}</span></td>
                <td>{item.lastRestocked === "—" ? "—" : `${item.lastRestocked} · ${item.restockedBy}`}</td>
                <td>
                  {item.status === "ok" || item.status === "good" ? null : item.requested ? (
                    <button type="button" className="btn tiny" onClick={() => undoRestock(item.id)}>undo</button>
                  ) : (
                    <button type="button" className="btn tiny" onClick={() => requestRestock(item.id)}>request</button>
                  )}
                  {item.status === "ok" || item.status === "good" ? null : (
                    <button type="button" className="btn tiny" onClick={() => markRestocked(item.id)}>restocked</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Decor id="inventory-star" className="star-slot">
          <Star className="float-star" size={22} />
        </Decor>
      </article>

      <div className="only-mobile m-inv">
        <div className="filters">
          <button type="button" className={cx("chip", inventoryFilter === "all" && "on")} onClick={() => setInventoryFilter("all")}>all</button>
          <button type="button" className={cx("chip pink", inventoryFilter === "low" && "on")} onClick={() => setInventoryFilter("low")}>low stock ({lowCount})</button>
          <button type="button" className={cx("chip yellow", inventoryFilter === "restock" && "on")} onClick={() => setInventoryFilter("restock")}>need restock ({restockCount})</button>
        </div>
        {visible.map((item) => (
          <div className="supply-row" key={item.id}>
            <span className="item-ico">{glyph(item.name)}</span>
            <span>
              <strong>{item.name}</strong>
              <small>{item.stockLabel} · {item.lastRestocked === "—" ? "not restocked yet" : `${item.lastRestocked} · ${item.restockedBy}`}</small>
              <span className="stock-bar"><i style={{ width: `${item.level}%` }} /></span>
            </span>
            <em className={cx("status", stockTone(item))}>{item.status}</em>
            {item.requested ? (
              <button type="button" className="btn tiny" onClick={() => undoRestock(item.id)}>undo</button>
            ) : item.status === "ok" || item.status === "good" ? null : (
              <button type="button" className="btn tiny" onClick={() => requestRestock(item.id)}>request</button>
            )}
            {item.status === "ok" || item.status === "good" ? null : (
              <button type="button" className="btn tiny" onClick={() => markRestocked(item.id)}>restocked</button>
            )}
          </div>
        ))}
        <button type="button" className="btn btn-dark block" onClick={() => openModal({ type: "restock" })}>request restock</button>
      </div>
    </div>
  );
}

function glyph(name: string) {
  if (name.includes("paper") || name.includes("towel")) return "▭";
  if (name.includes("soap") || name.includes("detergent")) return "🧴";
  if (name.includes("bag")) return "▢";
  return "◻";
}

function stockTone(item: InventoryItem) {
  if (item.status === "ok" || item.status === "good") return "ok";
  if (item.status === "need restock") return "need";
  return "soon";
}
