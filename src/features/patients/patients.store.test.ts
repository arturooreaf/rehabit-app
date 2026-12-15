import { afterEach, describe, expect, it, vi } from "vitest";
import type { Patient } from "@/features/patients/patients.schemas";
import { getPatients } from "@/features/patients/patients.service";
import { usePatientStore } from "@/features/patients/patients.store";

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

afterEach(() => {
  usePatientStore.getState().reset();
  getPatientsMock.mockReset();
});

describe("patient store", () => {
  it("loads the patients", async () => {
    getPatientsMock.mockResolvedValue([patient]);

    await usePatientStore.getState().loadPatients();

    expect(usePatientStore.getState().patients).toEqual([patient]);
    expect(usePatientStore.getState().isLoading).toBe(false);
  });

  it("reset forgets the loaded patients", async () => {
    getPatientsMock.mockResolvedValue([patient]);
    await usePatientStore.getState().loadPatients();

    usePatientStore.getState().reset();

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(usePatientStore.getState().isLoading).toBe(false);
  });

  it("a load that finishes after a reset does not bring the patients back", async () => {
    let answer: (patients: Patient[]) => void = () => {};
    getPatientsMock.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const pending = usePatientStore.getState().loadPatients();
    usePatientStore.getState().reset();
    answer([patient]);
    await pending;

    expect(usePatientStore.getState().patients).toEqual([]);
    expect(usePatientStore.getState().isLoading).toBe(false);
  });

  it("a failed load stops loading and keeps the patients already shown", async () => {
    getPatientsMock.mockResolvedValueOnce([patient]);
    await usePatientStore.getState().loadPatients();
    getPatientsMock.mockRejectedValueOnce(new Error("Loading patients failed with status 500"));

    await expect(usePatientStore.getState().loadPatients()).resolves.toBeUndefined();

    expect(usePatientStore.getState().patients).toEqual([patient]);
    expect(usePatientStore.getState().isLoading).toBe(false);
  });
});
