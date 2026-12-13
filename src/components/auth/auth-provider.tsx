"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { AuthStatus } from "@/lib/auth-types";
import { signedOutStatus } from "@/lib/auth-types";

type AuthContextValue = {
  status: AuthStatus;
  loading: boolean;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>(signedOutStatus);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/auth/status", { cache: "no-store" });
      if (!response.ok) return;
      setStatus((await response.json()) as AuthStatus);
    } catch {
      // Leave the last known state; auth is optional for composing.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Session lookup is an external fetch; the state update happens after it
    // resolves, not during the render pass.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ status, loading, refresh }),
    [status, loading, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthStatus() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthStatus must be used inside <AuthProvider>.");
  }
  return context;
}
