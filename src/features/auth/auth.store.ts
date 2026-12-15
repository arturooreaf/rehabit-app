import { create } from "zustand";
import {
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "@/features/auth/auth.service";
import { ApiError } from "@/shared/api/api-error";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { clearToken, getToken, setToken, subscribeToToken } from "@/shared/auth/token-storage";

export type LoginOutcome = "ok" | "invalid_credentials" | "failed";

export type RegisterOutcome = "registered" | "email_taken" | "failed";

// Without a saved token the refresh cookie may still hold a session, so the
// app asks for it once before sending anyone to the login page
export type SessionRestore = "pending" | "running" | "finished";

interface AuthState {
  token: string | null;
  sessionRestore: SessionRestore;
  restoreSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<LoginOutcome>;
  register: (name: string, email: string, password: string) => Promise<RegisterOutcome>;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()((set, get) => ({
  token: getToken(),
  sessionRestore: getToken() === null ? "pending" : "finished",
  restoreSession: async () => {
    if (get().sessionRestore !== "pending") {
      return;
    }
    set({ sessionRestore: "running" });
    try {
      await refreshAccessToken(null);
    } catch {
      // A browser that refuses the cross-tab lock leaves the user logged out
    } finally {
      // Anything else would keep the page on "restoring" forever
      set({ sessionRestore: "finished" });
    }
  },
  login: async (email, password) => {
    try {
      setToken(await loginRequest(email, password));
      return "ok";
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return "invalid_credentials";
      }
      return "failed";
    }
  },
  register: async (name, email, password) => {
    try {
      await registerRequest(name, email, password);
      return "registered";
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        return "email_taken";
      }
      return "failed";
    }
  },
  logout: () => {
    clearToken();
    // Revoke the session in the api too, or a stolen refresh cookie would keep working
    void logoutRequest();
  },
}));

// The token also changes outside the store (a refresh, an expired session,
// another tab), so the store follows the storage instead of keeping its own copy.
// Once a session starts or ends there is nothing left to restore: trying it
// after a logout could race the revoke and bring the session back.
subscribeToToken((token) => {
  useAuthStore.setState({ token, sessionRestore: "finished" });
});
