import { useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import type { Appointment } from "@/features/schedule/schedule.types";
import {
  formatDuration,
  formatLongDate,
  isSameDay,
  toMinutes,
} from "@/features/schedule/schedule.time";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

function SchedulePage() {
  const selectedDate = useScheduleStore((state) => state.selectedDate);
  const appointments = useScheduleStore((state) => state.appointments);
  const isLoading = useScheduleStore((state) => state.isLoading);
  const loadAppointments = useScheduleStore((state) => state.loadAppointments);
  const changeDayBy = useScheduleStore((state) => state.changeDayBy);
  const goToToday = useScheduleStore((state) => state.goToToday);

  useEffect(() => {
    loadAppointments();
  }, [selectedDate, loadAppointments]);

  const now = new Date();
  const isToday = isSameDay(selectedDate, now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  let bookedMinutes = 0;
  for (const appointment of appointments) {
    bookedMinutes += toMinutes(appointment.endTime) - toMinutes(appointment.startTime);
  }

  let nextAppointment: Appointment | undefined;
  for (const appointment of appointments) {
    const isStillAhead = !isToday || toMinutes(appointment.endTime) > nowMinutes;
    if (isStillAhead) {
      nextAppointment = appointment;
      break;
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <title>Schedule · Rehabit</title>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Schedule</h1>
          <p className="text-sm text-muted-foreground">{formatLongDate(selectedDate)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous day"
            onClick={() => changeDayBy(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={goToToday} disabled={isToday}>
            Today
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next day"
            onClick={() => changeDayBy(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label="Appointments"
          value={String(appointments.length)}
          isLoading={isLoading}
        />
        <SummaryCard
          label="Booked time"
          value={formatDuration(bookedMinutes)}
          isLoading={isLoading}
        />
        <SummaryCard
          label={isToday ? "Next up" : "First appointment"}
          value={
            nextAppointment ? `${nextAppointment.startTime} · ${nextAppointment.patientName}` : "—"
          }
          isLoading={isLoading}
        />
      </section>

      {isLoading && <p>Loading…</p>}
      {!isLoading && appointments.length === 0 && <p>No appointments on this day</p>}
      <ul>
        {appointments.map((appointment) => (
          <li key={appointment.id}>
            {appointment.startTime} – {appointment.endTime} {appointment.patientName}{" "}
            {appointment.type}
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SummaryCardProps {
  label: string;
  value: string;
  isLoading: boolean;
}

function SummaryCard({ label, value, isLoading }: SummaryCardProps) {
  return (
    <Card>
      <CardContent className="space-y-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        {isLoading ? (
          <Skeleton className="h-7 w-24" />
        ) : (
          <p className="truncate text-xl font-semibold">{value}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default SchedulePage;
