import { afterEach, describe, expect, it, vi } from "vitest";
import { getPatients } from "@/features/patients/patients.service";
import { request } from "@/shared/api/request";

vi.mock("@/shared/api/request", () => ({
  request: vi.fn(),
}));

const requestMock = vi.mocked(request);

afterEach(() => {
  requestMock.mockReset();
});

describe("getPatients", () => {
  it("returns the patients the api sends", async () => {
    const patient = { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: null, owner_id: 7 };
    requestMock.mockResolvedValue(new Response(JSON.stringify([patient]), { status: 200 }));

    await expect(getPatients()).resolves.toEqual([patient]);
    expect(requestMock).toHaveBeenCalledWith("/patients");
  });

  it("reports the status when the session ended and the body is empty", async () => {
    requestMock.mockResolvedValue(new Response(null, { status: 401 }));

    await expect(getPatients()).rejects.toThrow("status 401");
  });

  it("reports the status of a server error", async () => {
    requestMock.mockResolvedValue(new Response("oops", { status: 500 }));

    await expect(getPatients()).rejects.toThrow("status 500");
  });

  it("rejects a list with an unexpected shape", async () => {
    requestMock.mockResolvedValue(new Response(JSON.stringify([{ id: "1" }]), { status: 200 }));

    await expect(getPatients()).rejects.toThrow();
  });
});
