import { useCallback, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { RequireUser } from "./auth/RequireUser";
import { Layout } from "./components/Layout";
import { ChoreDetailPage } from "./pages/ChoreDetailPage";
import { ChoresPage } from "./pages/ChoresPage";
import { ExpensesPage } from "./pages/ExpensesPage";
import { HomePage } from "./pages/HomePage";
import { IntegrationsPage } from "./pages/IntegrationsPage";
import { InventoryPage } from "./pages/InventoryPage";
import { LoadingPage } from "./pages/LoadingPage";
import { LoginPage } from "./pages/LoginPage";
import { RoommatesPage } from "./pages/RoommatesPage";
import { SchedulePage } from "./pages/SchedulePage";
import { SignUpPage } from "./pages/SignUpPage";
import { SwapPage } from "./pages/SwapPage";
import { TrackerPage } from "./pages/TrackerPage";
import { VacationPage } from "./pages/VacationPage";
import { VotePage } from "./pages/VotePage";
import { WrappedPage } from "./pages/WrappedPage";

export default function App() {
  const [booting, setBooting] = useState(true);
  const finishBoot = useCallback(() => setBooting(false), []);

  if (booting) return <LoadingPage onDone={finishBoot} />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="login" element={<LoginPage />} />
        <Route path="signup" element={<SignUpPage />} />
        <Route element={<RequireUser><Layout /></RequireUser>}>
          <Route index element={<HomePage />} />
          <Route path="chores" element={<ChoresPage />} />
          <Route path="chores/:id" element={<ChoreDetailPage />} />
          <Route path="roommates" element={<RoommatesPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="schedule/vote" element={<VotePage />} />
          <Route path="schedule/vacation" element={<VacationPage />} />
          <Route path="schedule/integrations" element={<IntegrationsPage />} />
          <Route path="swap" element={<SwapPage />} />
          <Route path="swap/:id" element={<SwapPage />} />
          <Route path="expenses" element={<ExpensesPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="tracker" element={<TrackerPage />} />
          <Route path="wrapped" element={<WrappedPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
