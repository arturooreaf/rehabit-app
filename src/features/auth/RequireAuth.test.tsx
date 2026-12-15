import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { useAuthStore } from "@/features/auth/auth.store";
import { getRedirectTarget } from "@/features/auth/redirect-target";
import { refreshAccessToken } from "@/shared/api/refresh-access-token";
import { getSessionEpoch, saveRefreshedToken } from "@/shared/auth/token-storage";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));
vi.mock("@/features/auth/auth.service", () => ({
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
}));
vi.mock("@/shared/api/refresh-access-token", () => ({
  refreshAccessToken: vi.fn(),
}));

const refreshMock = vi.mocked(refreshAccessToken);
let storage: Map<string, string>;

// Stands in for the login page and shows where it would send the user back to
function LoginProbe() {
  const location = useLocation();
  return <p>Login page, back to {getRedirectTarget(location.state)}</p>;
}

function renderGuard(path: string): void {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<LoginProbe />} />
        <Route
          path="/patients"
          element={
            <RequireAuth>
              <p>Private page</p>
            </RequireAuth>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  useAuthStore.setState({ token: null, sessionRestore: "pending" });
});

afterEach(() => {
  refreshMock.mockReset();
  vi.unstubAllGlobals();
});

describe("RequireAuth", () => {
  it("shows the page right away when there is a token", () => {
    useAuthStore.setState({ token: "access-1", sessionRestore: "finished" });

    renderGuard("/patients");

    expect(screen.getByText("Private page")).toBeInTheDocument();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("waits for the session restore and then shows the page", async () => {
    // The real refresh saves what it gets, which is how the store learns the token
    let finishRefresh: () => void = () => {};
    refreshMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishRefresh = () => {
            saveRefreshedToken("restored-access", getSessionEpoch());
            resolve("restored-access");
          };
        }),
    );

    renderGuard("/patients");

    expect(screen.getByRole("status")).toHaveTextContent("Restoring your session");
    expect(screen.queryByText("Private page")).not.toBeInTheDocument();

    await act(async () => {
      finishRefresh();
    });

    expect(screen.getByText("Private page")).toBeInTheDocument();
    expect(refreshMock).toHaveBeenCalledTimes(1);
  });

  it("sends the user to the login page with the page they asked for", async () => {
    refreshMock.mockResolvedValue(null);

    renderGuard("/patients?page=2#notes");

    expect(
      await screen.findByText("Login page, back to /patients?page=2#notes"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Private page")).not.toBeInTheDocument();
  });

  it("sends the user to the login page when the restore itself fails", async () => {
    refreshMock.mockRejectedValue(new Error("lock refused"));

    renderGuard("/patients");

    expect(await screen.findByText("Login page, back to /patients")).toBeInTheDocument();
  });
});
