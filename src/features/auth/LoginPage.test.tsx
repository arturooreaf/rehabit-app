import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import LoginPage from "@/features/auth/LoginPage";
import type { LoginOutcome } from "@/features/auth/auth.store";

interface LoginState {
  token: string | null;
  login: () => Promise<LoginOutcome>;
}

// Server rendering reads a zustand store's initial state only, so the test
// hands the page a plain state it can change between renders
const authState = vi.hoisted(() => ({ current: {} as LoginState }));

vi.mock("@/features/auth/auth.store", () => ({
  useAuthStore: <T,>(selector: (state: LoginState) => T): T => selector(authState.current),
}));

function renderLogin(token: string | null): string {
  authState.current = { token, login: async () => "ok" };
  return renderToString(
    <MemoryRouter initialEntries={["/login"]}>
      <LoginPage />
    </MemoryRouter>,
  );
}

describe("LoginPage", () => {
  it("shows the form when there is no session", () => {
    expect(renderLogin(null)).toContain("Log in to your clinic");
  });

  it("does not show the form to a user who is already logged in", () => {
    expect(renderLogin("access-1")).not.toContain("Log in to your clinic");
  });
});
