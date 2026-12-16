import { afterEach, describe, expect, it, vi } from "vitest";
import type { Patient } from "@/features/patients/patients.schemas";
import { getPatients } from "@/features/patients/patients.service";
import { usePatientStore } from "@/features/patients/patients.store";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/features/patients/patients.service", () => ({
  getPatients: vi.fn(),
}));

const getPatientsMock = vi.mocked(getPatients);

const patient: Patient = {
  id: 1,
  name: "Lucía Ferrer",
  age: 34,
  diagnosis: "Ankle sprain",
  ownerId: 7,
};

const otherPatient: Patient = {
  id: 2,
  name: "Tomás Rivera",
  age: 51,
  diagnosis: null,
  ownerId: 7,
};

function answerLater(): { promise: Promise<Patient[]>; answer: (patients: Patient[]) => void } {
  let answer: (patients: Patient[]) => void = () => {};
  const promise = new Promise<Patient[]>((resolve) => {
    answer = resolve;
  });
  return { promise, answer };
}

afterEach(() => {
  usePatientStore.getState().reset();
  getPatientsMock.mockReset();
});

describe("patient store", () => {
  it("starts idle so the page can show loading before the first answer", () => {
    expect(usePatientStore.getState().status).toBe("idle");
  });

  it("is loading while the api has not answered", () => {
    getPatientsMock.mockReturnValue(answerLater().promise);

    void usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().status).toBe("loading");
  });

  it("loads the patients", async () => {
    getPatientsMock.mockResolvedValue([patient]);

    await usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().patients).toEqual([patient]);
    expect(usePatientStore.getState().status).toBe("success");
  });

  it("an empty list is a success, not an error", async () => {
    getPatientsMock.mockResolvedValue([]);

    await usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(usePatientStore.getState().status).toBe("success");
  });

  it("a failed load ends in error with a spanish message instead of loading forever", async () => {
    getPatientsMock.mockRejectedValue(new ApiError(500, "Internal Server Error"));

    await expect(usePatientStore.getState().loadPatients()).resolves.toBeUndefined();

    const state = usePatientStore.getState();
    expect(state.status).toBe("error");
    expect(state.errorMessage).toBe(
      "El servidor no responde ahora mismo. Inténtalo de nuevo en unos minutos.",
    );
  });

  it("a network failure ends in error without its technical message", async () => {
    getPatientsMock.mockRejectedValue(new TypeError("Failed to fetch"));

    await usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().status).toBe("error");
    expect(usePatientStore.getState().errorMessage).toBe(
      "No hay conexión con el servidor. Revisa tu conexión a internet.",
    );
  });

  it("a rejection that is not an Error still ends in error", async () => {
    getPatientsMock.mockRejectedValue("network down");

    await usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().status).toBe("error");
    expect(usePatientStore.getState().errorMessage).toBe(
      "Algo ha ido mal. Inténtalo de nuevo más tarde.",
    );
  });

  it("a retry after an error loads the patients and clears the error", async () => {
    getPatientsMock.mockRejectedValueOnce(new Error("Failed to fetch"));
    await usePatientStore.getState().loadPatients();
    getPatientsMock.mockResolvedValueOnce([patient]);

    await usePatientStore.getState().loadPatients();

    const state = usePatientStore.getState();
    expect(state.status).toBe("success");
    expect(state.errorMessage).toBeNull();
    expect(state.patients).toEqual([patient]);
  });

  it("an old load that resolves last does not overwrite the new one", async () => {
    const oldLoad = answerLater();
    const newLoad = answerLater();
    getPatientsMock.mockReturnValueOnce(oldLoad.promise).mockReturnValueOnce(newLoad.promise);

    const pendingOld = usePatientStore.getState().loadPatients();
    const pendingNew = usePatientStore.getState().loadPatients();
    newLoad.answer([otherPatient]);
    await pendingNew;
    oldLoad.answer([patient]);
    await pendingOld;

    expect(usePatientStore.getState().patients).toEqual([otherPatient]);
    expect(usePatientStore.getState().status).toBe("success");
  });

  it("reset forgets the loaded patients", async () => {
    getPatientsMock.mockResolvedValue([patient]);
    await usePatientStore.getState().loadPatients();

    usePatientStore.getState().reset();

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(usePatientStore.getState().status).toBe("idle");
  });

  it("a load that finishes after a reset does not bring the patients back", async () => {
    const pendingLoad = answerLater();
    getPatientsMock.mockReturnValue(pendingLoad.promise);

    const pending = usePatientStore.getState().loadPatients();
    usePatientStore.getState().reset();
    pendingLoad.answer([patient]);
    await pending;

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(usePatientStore.getState().status).toBe("idle");
  });
});
