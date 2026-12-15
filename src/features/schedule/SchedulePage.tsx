import { useEffect } from "react";
import { CalendarX2, ChevronLeft, ChevronRight, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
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
  const status = useScheduleStore((state) => state.status);
  const errorMessage = useScheduleStore((state) => state.errorMessage);
  const loadAppointments = useScheduleStore((state) => state.loadAppointments);
  const changeDayBy = useScheduleStore((state) => state.changeDayBy);
  const goToToday = useScheduleStore((state) => state.goToToday);
  const { t } = useTranslation(["schedule", "common"]);

  // Changing the day loads it from the store; the page only loads on mount
  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments]);

  const kindStyles: Record<AppointmentKind, { label: string; bar: string }> = {
    assessment: { label: t("kinds.assessment"), bar: "bg-violet-500" },
    session: { label: t("kinds.session"), bar: "bg-sky-500" },
    review: { label: t("kinds.review"), bar: "bg-amber-500" },
  };
  const loadingRows = 4;

  const now = new Date();
  const shownDate = selectedDate ?? now;
  const isToday = isSameDay(shownDate, now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  // idle counts as loading so the empty state does not flash before the first answer
  const isLoading = status === "idle" || status === "loading";
  const isEmpty = status === "success" && appointments.length === 0;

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
      <title>{t("pageTitle")}</title>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{t("heading")}</h1>
            {/* The appointments are invented in schedule.service.ts until the api has them */}
            <Badge variant="outline">{t("demoBadge")}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">{formatLongDate(shownDate)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("previousDay")}
            onClick={() => changeDayBy(-1)}
          >
            <ChevronLeft />
          </Button>
          <Button variant="outline" onClick={goToToday} disabled={isToday}>
            {t("today")}
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("nextDay")}
            onClick={() => changeDayBy(1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          label={t("summary.appointments")}
          value={status === "error" ? "—" : String(appointments.length)}
          isLoading={isLoading}
        />
        <SummaryCard
          label={t("summary.bookedTime")}
          value={status === "error" ? "—" : formatDuration(bookedMinutes)}
          isLoading={isLoading}
        />
        <SummaryCard
          label={isToday ? t("summary.nextUp") : t("summary.firstAppointment")}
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

          {status === "error" && (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 py-12 text-center text-muted-foreground"
            >
              <CircleAlert className="size-10 text-destructive" />
              <div>
                <p className="font-medium text-foreground">{t("loadError")}</p>
                <p className="text-sm">{errorMessage}</p>
              </div>
              <Button variant="outline" onClick={() => void loadAppointments()}>
                {t("common:retry")}
              </Button>
            </div>
          )}

          {isEmpty && (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <CalendarX2 className="size-10" />
              <p>{t("empty")}</p>
            </div>
          )}

          {status === "success" &&
            appointments.map((appointment) => {
              const appointmentStatus: AppointmentStatus = isToday
                ? getStatus(appointment, nowMinutes)
                : "upcoming";
              const kindStyle = kindStyles[appointment.kind];
              const durationMinutes =
                toMinutes(appointment.endTime) - toMinutes(appointment.startTime);

              return (
                <div
                  key={appointment.id}
                  className={cn(
                    "flex items-center gap-4 py-4",
                    appointmentStatus === "done" && "opacity-50",
                  )}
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
                  {appointmentStatus === "now" && <Badge>{t("inProgress")}</Badge>}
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
