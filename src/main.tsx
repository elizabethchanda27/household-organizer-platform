import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import { STORAGE_KEY } from "./data";
import "./index.css";
import { TRPCReactProvider } from "./utils/trpc/provider";


try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    const theme = (JSON.parse(raw) as { state?: { theme?: string } }).state?.theme;
    if (theme === "dark" || theme === "light") document.documentElement.dataset.theme = theme;
  }
} catch {
  document.documentElement.dataset.theme = "light";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <TRPCReactProvider>
      <App />
    </TRPCReactProvider>
  </StrictMode>,
);