import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMemoryRouter } from "react-router-dom";
import { bootstrap } from "@/app/bootstrap";
import { useAuthStore } from "@/features/auth/auth.store";
import { usePatientStore } from "@/features/patients/patients.store";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { request } from "@/shared/api/request";
import { clearToken, getToken, setToken } from "@/shared/auth/token-storage";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();
let otherTab: BroadcastChannel;
let stop: () => void;

const patient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, ownerId: 7 };

function createRouter() {
  const routes = [
    { path: "/login", element: null },
    { path: "/patients", element: null },
  ];
  return createMemoryRouter(routes, { initialEntries: ["/patients?page=2"] });
}

beforeEach(() => {
  clearToken();
  setToken("old-access");
  otherTab = new BroadcastChannel("rehabit-auth");
  vi.stubGlobal("fetch", fetchMock);
  usePatientStore.setState({ patients: [patient] });
  useScheduleStore.setState({
    appointments: [
      {
        id: 1,
        startTime: "09:00",
        endTime: "09:45",
        patientName: "Lucía Ferrer",
        type: "Initial assessment",
        kind: "assessment",
      },
    ],
  });
});

afterEach(() => {
  stop();
  otherTab.close();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("bootstrap", () => {
  it("removes the token an older version left in localStorage", () => {
    const removedKeys: string[] = [];
    vi.stubGlobal("localStorage", { removeItem: (key: string) => removedKeys.push(key) });

    stop = bootstrap(createRouter());

    expect(removedKeys).toEqual(["token"]);
  });

  it("forgets the patients and the schedule on logout", () => {
    stop = bootstrap(createRouter());

    clearToken();

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(useScheduleStore.getState().appointments).toEqual([]);
  });

  it("keeps the data when the token is only renewed", () => {
    stop = bootstrap(createRouter());

    setToken("new-access");

    expect(usePatientStore.getState().patients).toEqual([patient]);
  });

  it("an ended session goes to login and remembers the page it was on", async () => {
    const router = createRouter();
    stop = bootstrap(router);
    fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

    await request("/patients");

    expect(getToken()).toBeNull();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.location.state).toMatchObject({
      from: { pathname: "/patients", search: "?page=2" },
    });
    expect(usePatientStore.getState().patients).toEqual([]);
  });

  it("a logout in another tab clears this tab too", () => {
    stop = bootstrap(createRouter());

    otherTab.postMessage("logout");

    expect(getToken()).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(usePatientStore.getState().patients).toEqual([]);
  });

  it("a login in another tab makes this tab restore its own session with the cookie", async () => {
    stop = bootstrap(createRouter());
    clearToken();
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ token: "this-tab-access" }), { status: 200 }),
    );

    otherTab.postMessage("login");

    await vi.waitFor(() => {
      expect(useAuthStore.getState().token).toBe("this-tab-access");
    });
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/auth/refresh", {
      method: "POST",
      credentials: "include",
    });
  });
});
