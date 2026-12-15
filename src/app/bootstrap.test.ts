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

// The auth store reads the saved token as soon as it is imported
const { storage, fakeLocalStorage } = vi.hoisted(() => {
  const saved = new Map<string, string>();
  const fake: Pick<Storage, "getItem" | "setItem" | "removeItem"> = {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => {
      saved.set(key, value);
    },
    removeItem: (key) => {
      saved.delete(key);
    },
  };
  vi.stubGlobal("localStorage", fake);
  return { storage: saved, fakeLocalStorage: fake };
});

const fetchMock = vi.fn<typeof fetch>();
let storageHandler: ((event: StorageEvent) => void) | undefined;
let stop: () => void;

const patient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, owner_id: 7 };

function createRouter() {
  const routes = [
    { path: "/login", element: null },
    { path: "/patients", element: null },
  ];
  return createMemoryRouter(routes, { initialEntries: ["/patients?page=2"] });
}

beforeEach(() => {
  storage.clear();
  storage.set("token", "old-access");
  vi.stubGlobal("localStorage", fakeLocalStorage);
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("window", {
    addEventListener: (_type: string, handler: (event: StorageEvent) => void) => {
      storageHandler = handler;
    },
    removeEventListener: () => {
      storageHandler = undefined;
    },
  });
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
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("bootstrap", () => {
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
    storage.delete("token");

    storageHandler?.({
      key: "token",
      newValue: null,
      storageArea: fakeLocalStorage,
    } as StorageEvent);

    expect(useAuthStore.getState().token).toBeNull();
    expect(usePatientStore.getState().patients).toEqual([]);
  });

  it("a login in another tab reaches this tab", () => {
    stop = bootstrap(createRouter());
    storage.set("token", "other-tab-access");

    storageHandler?.({
      key: "token",
      newValue: "other-tab-access",
      storageArea: fakeLocalStorage,
    } as StorageEvent);

    expect(useAuthStore.getState().token).toBe("other-tab-access");
  });
});
