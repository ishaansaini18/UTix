import { createContext, useEffect, useMemo, useState } from "react";

export const AuthContext = createContext(null);

const STORAGE_RESET_VERSION = "unified-proposals-account-reset-1";

function clearLegacyAccountData() {
  if (typeof window === "undefined") return;
  try {
    if (localStorage.getItem("utixAccountResetVersion") === STORAGE_RESET_VERSION) return;
    [
      "utixUser",
      "utixAccounts",
      "utixOrganizerAccounts",
      "utixAdminAccounts",
      "utixTickets",
      "utixHostRequests",
    ].forEach((key) => localStorage.removeItem(key));
    localStorage.setItem("utixAccountResetVersion", STORAGE_RESET_VERSION);
  } catch {
    // Continue sign-in without blocking the application if storage is disabled.
  }
}

clearLegacyAccountData();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("utixUser"));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) {
      localStorage.setItem("utixUser", JSON.stringify(user));
    } else {
      localStorage.removeItem("utixUser");
    }
  }, [user]);

  const value = useMemo(
    () => ({
      user,
      signIn: (account, role = "student") =>
        setUser({ ...account, role }),
      logout: () => {
        localStorage.removeItem("utixUser");
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
