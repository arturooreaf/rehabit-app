import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import PatientsPage from "@/features/patients/PatientsPage";
import type { Patient } from "@/features/patients/patients.schemas";
import { getPatients } from "@/features/patients/patients.service";
import { usePatientStore } from "@/features/patients/patients.store";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/features/patients/patients.service", () => ({
  getPatients: vi.fn(),
}));

const getPatientsMock = vi.mocked(getPatients);

const patients: Patient[] = [
  { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: "Ankle sprain", ownerId: 7 },
  { id: 2, name: "Tomás Rivera", age: 51, diagnosis: null, ownerId: 7 },
];

function hasSkeletons(container: HTMLElement): boolean {
  return container.querySelector('[data-slot="skeleton"]') !== null;
}

afterEach(() => {
  usePatientStore.getState().reset();
  getPatientsMock.mockReset();
});

describe("PatientsPage", () => {
  it("shows loading, not the empty state, while the first load runs", () => {
    getPatientsMock.mockReturnValue(new Promise(() => {}));

    const { container } = render(<PatientsPage />);

    expect(hasSkeletons(container)).toBe(true);
    expect(screen.queryByText("No patients yet")).not.toBeInTheDocument();
    expect(getPatientsMock).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state once an empty list arrives", async () => {
    getPatientsMock.mockResolvedValue([]);

    const { container } = render(<PatientsPage />);

    expect(await screen.findByText("No patients yet")).toBeInTheDocument();
    expect(hasSkeletons(container)).toBe(false);
  });

  it("lists every patient with initials, age and diagnosis", async () => {
    getPatientsMock.mockResolvedValue(patients);

    render(<PatientsPage />);

    const lucia = await screen.findByRole("row", { name: /Lucía Ferrer/ });
    expect(within(lucia).getByText("LF")).toBeInTheDocument();
    expect(within(lucia).getByText("34")).toBeInTheDocument();
    expect(within(lucia).getByText("Ankle sprain")).toBeInTheDocument();
    const tomas = screen.getByRole("row", { name: /Tomás Rivera/ });
    expect(within(tomas).getByText("—")).toBeInTheDocument();
    expect(screen.getByText("2 patients")).toBeInTheDocument();
  });

  it("shows the api message and loads again when the user retries", async () => {
    getPatientsMock.mockRejectedValueOnce(new ApiError(503, "The clinic server is restarting"));
    getPatientsMock.mockResolvedValueOnce(patients);
    render(<PatientsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not load the patients");
    expect(alert).toHaveTextContent("The clinic server is restarting");
    expect(screen.queryByText("No patients yet")).not.toBeInTheDocument();

    await userEvent.setup().click(within(alert).getByRole("button", { name: "Retry" }));

    expect(await screen.findByRole("row", { name: /Lucía Ferrer/ })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getPatientsMock).toHaveBeenCalledTimes(2);
  });

  it("hides technical errors behind a readable message", async () => {
    getPatientsMock.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<PatientsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Algo ha ido mal. Inténtalo de nuevo más tarde.");
    expect(alert).not.toHaveTextContent("Failed to fetch");
  });
});
