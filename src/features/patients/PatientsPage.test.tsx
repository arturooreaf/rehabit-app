import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { PatientsPage } from "@/features/patients/PatientsPage";
import type { Patient } from "@/features/patients/patients.schemas";
import { getPatients } from "@/features/patients/patients.service";
import { usePatientStore } from "@/features/patients/patients.store";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/features/patients/patients.service", () => ({
  getPatients: vi.fn(),
}));

const getPatientsMock = vi.mocked(getPatients);

const patients: Patient[] = [
  { id: 1, name: "Lucía Ferrer", age: 34, diagnosis: "Esguince de tobillo", ownerId: 7 },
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
    expect(screen.queryByText("Todavía no tienes pacientes")).not.toBeInTheDocument();
    expect(getPatientsMock).toHaveBeenCalledTimes(1);
  });

  it("shows the empty state once an empty list arrives", async () => {
    getPatientsMock.mockResolvedValue([]);

    const { container } = render(<PatientsPage />);

    expect(await screen.findByText("Todavía no tienes pacientes")).toBeInTheDocument();
    expect(hasSkeletons(container)).toBe(false);
  });

  it("lists every patient with initials, age and diagnosis", async () => {
    getPatientsMock.mockResolvedValue(patients);

    render(<PatientsPage />);

    const lucia = await screen.findByRole("row", { name: /Lucía Ferrer/ });
    expect(within(lucia).getByText("LF")).toBeInTheDocument();
    expect(within(lucia).getByText("34")).toBeInTheDocument();
    expect(within(lucia).getByText("Esguince de tobillo")).toBeInTheDocument();
    const tomas = screen.getByRole("row", { name: /Tomás Rivera/ });
    expect(within(tomas).getByText("—")).toBeInTheDocument();
    expect(screen.getByText("2 pacientes")).toBeInTheDocument();
  });

  it("counts a single patient in the singular", async () => {
    getPatientsMock.mockResolvedValue(patients.slice(0, 1));

    render(<PatientsPage />);

    expect(await screen.findByText("1 paciente")).toBeInTheDocument();
  });

  it("explains the error in spanish and loads again when the user retries", async () => {
    getPatientsMock.mockRejectedValueOnce(new ApiError(503, "Service Unavailable"));
    getPatientsMock.mockResolvedValueOnce(patients);
    render(<PatientsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se han podido cargar los pacientes");
    expect(alert).toHaveTextContent(
      "El servidor no responde ahora mismo. Inténtalo de nuevo en unos minutos.",
    );
    expect(alert).not.toHaveTextContent("Service Unavailable");
    expect(screen.queryByText("Todavía no tienes pacientes")).not.toBeInTheDocument();

    await userEvent.setup().click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("row", { name: /Lucía Ferrer/ })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(getPatientsMock).toHaveBeenCalledTimes(2);
  });

  it("hides technical errors behind a readable message", async () => {
    getPatientsMock.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<PatientsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "No hay conexión con el servidor. Revisa tu conexión a internet.",
    );
    expect(alert).not.toHaveTextContent("Failed to fetch");
  });

  it("announces the loading and names the table once the patients arrive", async () => {
    getPatientsMock.mockResolvedValue(patients);
    render(<PatientsPage />);

    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");

    // The initials repeat the name next to them, so they are hidden from screen readers
    const cell = await screen.findByRole("cell", { name: "Lucía Ferrer" });
    expect(screen.getByRole("table", { name: "Pacientes" })).toContainElement(cell);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
