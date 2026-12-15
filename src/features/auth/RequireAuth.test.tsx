import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { RequireAuth } from "@/features/auth/RequireAuth";
import type { SessionRestore } from "@/features/auth/auth.store";

interface GuardState {
  token: string | null;
  sessionRestore: SessionRestore;
  restoreSession: () => Promise<void>;
}

// Server rendering reads a zustand store's initial state only, so the test
// hands the guard a plain state it can change between renders
const authState = vi.hoisted(() => ({ current: {} as GuardState }));

vi.mock("@/features/auth/auth.store", () => ({
  useAuthStore: <T,>(selector: (state: GuardState) => T): T => selector(authState.current),
}));

function setAuth(token: string | null, sessionRestore: SessionRestore): void {
  authState.current = { token, sessionRestore, restoreSession: async () => {} };
}

// Rendering on the server shows what the guard paints first; effects such as
// the redirect itself do not run there
function renderGuard(): string {
  return renderToString(
    <MemoryRouter initialEntries={["/patients"]}>
      <RequireAuth>
        <p>Private page</p>
      </RequireAuth>
    </MemoryRouter>,
  );
}

describe("RequireAuth", () => {
  it("shows the page when there is a token", () => {
    setAuth("access-1", "finished");

    expect(renderGuard()).toContain("Private page");
  });

  it("waits while the session is being restored", () => {
    setAuth(null, "running");

    const html = renderGuard();

    expect(html).toContain("Restoring your session");
    expect(html).not.toContain("Private page");
  });

  it("hides the page once there is no session to restore", () => {
    setAuth(null, "finished");

    const html = renderGuard();

    expect(html).not.toContain("Private page");
    expect(html).not.toContain("Restoring your session");
  });
});
