import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPatients } from "@/features/patients/patients.service";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/shared/config/env", () => ({
  env: { VITE_API_URL: "http://api.test" },
}));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("localStorage", {
    getItem: () => "access-1",
    setItem: () => {},
    removeItem: () => {},
  });
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

describe("getPatients", () => {
  it("returns the patients the api sends in camelCase", async () => {
    const apiPatient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, owner_id: 7 };
    fetchMock.mockResolvedValue(new Response(JSON.stringify([apiPatient]), { status: 200 }));

    await expect(getPatients()).resolves.toEqual([
      { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, ownerId: 7 },
    ]);
    expect(fetchMock).toHaveBeenCalledWith("http://api.test/patients", expect.any(Object));
  });

  it("returns an empty list when there are no patients", async () => {
    fetchMock.mockResolvedValue(new Response("[]", { status: 200 }));

    await expect(getPatients()).resolves.toEqual([]);
  });

  it("reports a server error as an ApiError with its status", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: "Server error" }), { status: 500 }),
    );

    const failure = getPatients();

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await expect(failure).rejects.toMatchObject({ status: 500, message: "Server error" });
  });

  it("rejects a list with an unexpected shape", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([{ id: "1" }]), { status: 200 }));

    await expect(getPatients()).rejects.toThrow();
  });
});
