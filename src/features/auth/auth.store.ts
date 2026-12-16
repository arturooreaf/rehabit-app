import { create } from "zustand";
import {
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
} from "@/features/auth/auth.service";
import { ApiError } from "@/shared/api/api-error";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { withAuthLock } from "@/shared/auth/auth-lock";
import { clearToken, getToken, setToken, subscribeToToken } from "@/shared/auth/token-storage";

export type LoginOutcome = "ok" | "invalid_credentials" | "failed";

export type RegisterOutcome = "registered" | "email_taken" | "failed";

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
    await refreshAccessToken(null).catch(() => null);
    set({ sessionRestore: "finished" });
  },
  login: async (email, password) => {
    try {
      setToken(await withAuthLock(() => loginRequest(email, password)));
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
    void withAuthLock(() => logoutRequest());
  },
}));

subscribeToToken((token) => {
  useAuthStore.setState({ token, sessionRestore: "finished" });
});
