import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import SchedulePage from "@/features/schedule/SchedulePage";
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
  type: "Initial assessment",
  kind: "assessment",
};

afterEach(() => {
  useScheduleStore.getState().reset();
  getAppointmentsMock.mockReset();
});

describe("SchedulePage", () => {
  it("tells the user the appointments are demo data", async () => {
    getAppointmentsMock.mockResolvedValue([]);

    render(<SchedulePage />);

    expect(await screen.findByText("No appointments on this day")).toBeInTheDocument();
    expect(screen.getByText("Demo data")).toBeInTheDocument();
  });

  it("shows loading, not the empty state, while the first load runs", () => {
    getAppointmentsMock.mockReturnValue(new Promise(() => {}));

    const { container } = render(<SchedulePage />);

    expect(container.querySelector('[data-slot="skeleton"]')).not.toBeNull();
    expect(screen.queryByText("No appointments on this day")).not.toBeInTheDocument();
  });

  it("shows the error and loads the day again when the user retries", async () => {
    getAppointmentsMock.mockRejectedValueOnce(new ApiError(503, "The clinic server is restarting"));
    getAppointmentsMock.mockResolvedValueOnce([appointment]);
    render(<SchedulePage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Could not load the appointments");
    expect(alert).toHaveTextContent("The clinic server is restarting");
    expect(screen.queryByText("No appointments on this day")).not.toBeInTheDocument();

    await userEvent.setup().click(within(alert).getByRole("button", { name: "Retry" }));

    expect(await screen.findByText(/Initial assessment/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
