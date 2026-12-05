import type { ReactNode } from "react";
import { useHousehold } from "../store";
import { cx } from "../utils";

// A built-in decoration. The × shows only while the cabinet is in remove mode.
export function Decor({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const { hiddenDecor, hideDecor } = useHousehold();
  if (hiddenDecor.includes(id)) return null;
  return (
    <div className={cx("decor", className)}>
      {children}
      <button type="button" className="decor-x only-desktop" aria-label="Remove decoration" onClick={() => hideDecor(id)}>
        ×
      </button>
    </div>
  );
}
