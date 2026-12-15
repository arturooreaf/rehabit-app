import { useEffect } from "react";
import { CalendarX2, ChevronLeft, ChevronRight } from "lucide-react";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import type { Appointment, AppointmentKind } from "@/features/schedule/schedule.schemas";
import {
  formatDuration,
  formatLongDate,
  isSameDay,
  toMinutes,
} from "@/features/schedule/schedule.time";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "cn";

type AppointmentStatus = "done" | "now" | "upcoming";

function getStatus(appointment: Appointment, nowMinutes: number): AppointmentStatus {
  if (nowMinutes >= toMinutes(appointment.endTime)) {
    return "done";
  }
  if (nowMinutes >= toMinutes(appointment.startTime)) {
    return "now";
  }
  return "upcoming";
}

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

  const kindStyles: Record<AppointmentKind, { label: string; bar: string }> = {
    assessment: { label: "Assessment", bar: "bg-violet-500" },
    session: { label: "Session", bar: "bg-sky-500" },
    review: { label: "Review", bar: "bg-amber-500" },
  };
  const loadingRows = 4;

  const now = new Date();
  const isToday = isSameDay(selectedDate, now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isEmpty = !isLoading && appointments.length === 0;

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

      <Card>
        <CardContent className="divide-y">
          {isLoading &&
            Array.from({ length: loadingRows }, (_, index) => (
              <div key={index} className="flex items-center gap-4 py-4">
                <Skeleton className="h-10 w-14" />
                <Skeleton className="h-10 w-1" />
                <Skeleton className="h-10 flex-1" />
              </div>
            ))}

          {isEmpty && (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <CalendarX2 className="size-10" />
              <p>No appointments on this day</p>
            </div>
          )}

          {!isLoading &&
            appointments.map((appointment) => {
              const status: AppointmentStatus = isToday
                ? getStatus(appointment, nowMinutes)
                : "upcoming";
              const kindStyle = kindStyles[appointment.kind];
              const durationMinutes =
                toMinutes(appointment.endTime) - toMinutes(appointment.startTime);

              return (
                <div
                  key={appointment.id}
                  className={cn("flex items-center gap-4 py-4", status === "done" && "opacity-50")}
                >
                  <div className="w-14 text-right">
                    <p className="font-medium tabular-nums">{appointment.startTime}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {appointment.endTime}
                    </p>
                  </div>
                  <span className={cn("h-10 w-1 rounded-full", kindStyle.bar)} />
                  <div className="flex-1">
                    <p className="font-medium">{appointment.patientName}</p>
                    <p className="text-sm text-muted-foreground">
                      {appointment.type} · {formatDuration(durationMinutes)}
                    </p>
                  </div>
                  {status === "now" && <Badge>In progress</Badge>}
                  <Badge variant="secondary">{kindStyle.label}</Badge>
                </div>
              );
            })}
        </CardContent>
      </Card>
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
