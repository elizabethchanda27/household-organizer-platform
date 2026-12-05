import type { ReactNode } from "react";

// A centered card for the login / sign up screens, using the app's existing styles.
export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <article className="card" style={{ width: "min(420px, 100%)", display: "grid", gap: 12, padding: 24 }}>
        {children}
      </article>
    </div>
  );
}