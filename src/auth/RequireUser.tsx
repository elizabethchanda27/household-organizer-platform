import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { HouseholdProvider } from "../store";
import { api } from "../utils/trpc/api";
import { AuthCard } from "./AuthCard";

export function RequireUser({ children }: { children: ReactNode }) {
  const profile = api.profiles.getAuthedUserProfile.useQuery();
  const house = api.household.load.useQuery(undefined, {
    enabled: Boolean(profile.data?.householdId),
    refetchOnWindowFocus: false,
  });

  if (profile.error?.data?.code === "UNAUTHORIZED") return <Navigate to="/login" replace />;
  if (profile.isSuccess && !profile.data?.householdId) return <Navigate to="/signup" replace />;
  if (profile.error || house.error) {
    return (
      <AuthCard>
        <p className="form-error">{(profile.error ?? house.error)?.message}</p>
        <button type="button" className="btn btn-dark" onClick={() => window.location.reload()}>try again</button>
      </AuthCard>
    );
  }
  if (!profile.data || !house.data) return <AuthCard><p className="quiet">loading your house…</p></AuthCard>;

  return (
    <HouseholdProvider key={profile.data.id} userId={profile.data.id} initial={house.data}>
      {children}
    </HouseholdProvider>
  );
}