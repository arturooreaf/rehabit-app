import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { SchedulePage } from "@/features/schedule/SchedulePage";
import type { Appointment } from "@/features/schedule/schedule.schemas";
import { getAppointments } from "@/features/schedule/schedule.service";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { ApiError } from "@/shared/api/api-error";

vi.mock("@/features/schedule/schedule.service", () => ({
  getAppointments: vi.fn(),
}));

const getAppointmentsMock = vi.mocked(getAppointments);

const appointment: Appointment = {
  id: 1,
  startTime: "09:00",
  endTime: "09:45",
  patientName: "Clara Palomo",
  type: "Valoración inicial",
  kind: "assessment",
};

afterEach(() => {
  vi.useRealTimers();
  useScheduleStore.getState().reset();
  getAppointmentsMock.mockReset();
});

describe("SchedulePage", () => {
  it("tells the user the appointments are demo data", async () => {
    getAppointmentsMock.mockResolvedValue([]);

    render(<SchedulePage />);

    expect(await screen.findByText("No hay citas este día")).toBeInTheDocument();
    expect(screen.getByText("Datos de ejemplo")).toBeInTheDocument();
  });

  it("shows loading, not the empty state, while the first load runs", () => {
    getAppointmentsMock.mockReturnValue(new Promise(() => {}));

    const { container } = render(<SchedulePage />);

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    expect(screen.queryByText("No hay citas este día")).not.toBeInTheDocument();
  });

  it("tells screen readers the day is loading and when it has finished", async () => {
    let resolveAppointments: (appointments: Appointment[]) => void = () => {};
    getAppointmentsMock.mockReturnValue(
      new Promise((resolve) => {
        resolveAppointments = resolve;
      }),
    );
    render(<SchedulePage />);

    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Cargando…");
    expect(status.closest("[aria-busy]")).toHaveAttribute("aria-busy", "true");

    await act(async () => resolveAppointments([appointment]));

    expect(status).toBeEmptyDOMElement();
    expect(status.closest("[aria-busy]")).toHaveAttribute("aria-busy", "false");
  });

  it("shows the error and loads the day again when the user retries", async () => {
    getAppointmentsMock.mockRejectedValueOnce(new ApiError(503, "Service Unavailable"));
    getAppointmentsMock.mockResolvedValueOnce([appointment]);
    render(<SchedulePage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se han podido cargar las citas");
    expect(alert).toHaveTextContent(
      "El servidor no responde ahora mismo. Inténtalo de nuevo en unos minutos.",
    );
    expect(alert).not.toHaveTextContent("Service Unavailable");
    expect(screen.queryByText("No hay citas este día")).not.toBeInTheDocument();

    await userEvent.setup().click(within(alert).getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByText(/Valoración inicial/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("names the day buttons for screen readers and moves to the next day", async () => {
    getAppointmentsMock.mockResolvedValue([]);
    render(<SchedulePage />);
    await screen.findByText("No hay citas este día");

    expect(screen.getByRole("button", { name: "Hoy" })).toBeDisabled();
    await userEvent.setup().click(screen.getByRole("button", { name: "Día siguiente" }));

    expect(screen.getByRole("button", { name: "Día anterior" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Hoy" })).toBeEnabled();
    expect(getAppointmentsMock).toHaveBeenCalledTimes(2);
  });

  it("stops showing an appointment as in progress once its end time passes", async () => {
    // Only the clock and the interval are faked: Testing Library still needs real timeouts
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date(2026, 11, 14, 9, 40));
    getAppointmentsMock.mockResolvedValue([appointment]);
    render(<SchedulePage />);
    await act(async () => {});

    expect(screen.getByText("En curso")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5 * 60_000);
    });

    expect(screen.queryByText("En curso")).not.toBeInTheDocument();
  });

  it("loads the new day when a page left open on today passes midnight", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date(2026, 11, 14, 23, 59, 30));
    getAppointmentsMock.mockResolvedValue([appointment]);
    render(<SchedulePage />);
    await act(async () => {});

    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });

    expect(getAppointmentsMock).toHaveBeenCalledTimes(2);
    expect(getAppointmentsMock).toHaveBeenLastCalledWith(new Date(2026, 11, 15, 0, 0, 30));
  });

  it("lists the appointments in order with their times and labels the summary", async () => {
    getAppointmentsMock.mockResolvedValue([
      appointment,
      { ...appointment, id: 2, startTime: "10:00", endTime: "11:00", patientName: "Hugo Lara" },
    ]);
    render(<SchedulePage />);

    const items = within(await screen.findByRole("list")).getAllByRole("listitem");
    expect(items).toHaveLength(2);
    expect(items[1]).toHaveTextContent("Hugo Lara");
    expect(items[0]?.querySelector("time")).toHaveAttribute("dateTime", "09:00");
    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const definitions = screen.getAllByRole("definition").map((value) => value.textContent);
    expect(terms[0]).toBe("Citas");
    expect(definitions[0]).toBe("2");
  });

  it("says in words that an appointment is finished, not only by fading it", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    vi.setSystemTime(new Date(2026, 11, 14, 10, 0));
    getAppointmentsMock.mockResolvedValue([appointment]);
    render(<SchedulePage />);
    await act(async () => {});

    expect(within(screen.getByRole("listitem")).getByText("Terminada")).toBeInTheDocument();
  });
});
