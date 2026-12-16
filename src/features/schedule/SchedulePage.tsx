import { useEffect } from "react";
import { CalendarX2, ChevronLeft, ChevronRight, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNow } from "@/shared/hooks/use-now";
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

interface AppointmentRow {
  appointment: Appointment;
  durationMinutes: number;
  status: AppointmentStatus;
}

function getStatus(appointment: Appointment, nowMinutes: number): AppointmentStatus {
  if (nowMinutes >= toMinutes(appointment.endTime)) {
    return "done";
  }
  if (nowMinutes >= toMinutes(appointment.startTime)) {
    return "now";
  }
  return "upcoming";
}

export function SchedulePage() {
  const selectedDate = useScheduleStore((state) => state.selectedDate);
  const appointments = useScheduleStore((state) => state.appointments);
  const status = useScheduleStore((state) => state.status);
  const errorMessage = useScheduleStore((state) => state.errorMessage);
  const loadAppointments = useScheduleStore((state) => state.loadAppointments);
  const changeDayBy = useScheduleStore((state) => state.changeDayBy);
  const goToToday = useScheduleStore((state) => state.goToToday);
  const { t } = useTranslation(["schedule", "common"]);

  const now = useNow(60_000);
  // Changing the day loads it from the store; the page loads on mount and again
  // at midnight, when "today" in the header moves on and the list must follow it
  const todayKey = now.toDateString();
  useEffect(() => {
    void loadAppointments();
  }, [loadAppointments, todayKey]);

  const kindBarClass: Record<AppointmentKind, string> = {
    assessment: "bg-violet-500",
    session: "bg-sky-500",
    review: "bg-amber-500",
  };
  const loadingRows = 4;

  const shownDate = selectedDate ?? now;
  const isToday = isSameDay(shownDate, now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  // idle counts as loading so the empty state does not flash before the first answer
  const isLoading = status === "idle" || status === "loading";
  const isEmpty = status === "success" && appointments.length === 0;

  const rows: AppointmentRow[] = [];
  let bookedMinutes = 0;
  for (const appointment of appointments) {
    const durationMinutes = toMinutes(appointment.endTime) - toMinutes(appointment.startTime);
    bookedMinutes += durationMinutes;
    rows.push({
      appointment,
      durationMinutes,
      status: isToday ? getStatus(appointment, nowMinutes) : "upcoming",
    });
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
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-6 lg:px-8">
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

      <dl className="grid gap-4 sm:grid-cols-3" aria-busy={isLoading}>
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
      </dl>

      <Card aria-busy={isLoading}>
        <CardContent className="divide-y">
          {/* Kept mounted so screen readers hear the text change instead of a new node appearing */}
          <p role="status" className="sr-only">
            {isLoading ? t("common:loading") : ""}
          </p>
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

          {status === "success" && rows.length > 0 && (
            <ol className="divide-y">
              {rows.map(({ appointment, durationMinutes, status: appointmentStatus }) => (
                <li
                  key={appointment.id}
                  className={cn(
                    "flex items-center gap-4 py-4",
                    appointmentStatus === "done" && "opacity-50",
                  )}
                >
                  <div className="w-14 text-right">
                    <time
                      dateTime={appointment.startTime}
                      className="block font-medium tabular-nums"
                    >
                      {appointment.startTime}
                    </time>
                    <time
                      dateTime={appointment.endTime}
                      className="block text-xs text-muted-foreground tabular-nums"
                    >
                      {appointment.endTime}
                    </time>
                  </div>
                  <span
                    aria-hidden="true"
                    className={cn("h-10 w-1 rounded-full", kindBarClass[appointment.kind])}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{appointment.patientName}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {appointment.type} · {formatDuration(durationMinutes)}
                    </p>
                  </div>
                  {/* Stacked on phones so the patient name keeps most of the row */}
                  <div className="flex flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-2">
                    {appointmentStatus === "now" && <Badge>{t("inProgress")}</Badge>}
                    {/* The faded row alone would say nothing to someone who cannot see it */}
                    {appointmentStatus === "done" && (
                      <Badge variant="outline">{t("finished")}</Badge>
                    )}
                    <Badge variant="secondary">{t(`kinds.${appointment.kind}`)}</Badge>
                  </div>
                </li>
              ))}
            </ol>
          )}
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
    // dt and dd sit right inside the card because a dl only allows one wrapping div per pair
    <Card className="gap-1">
      <dt className="px-(--card-spacing) text-sm text-muted-foreground">{label}</dt>
      <dd className="truncate px-(--card-spacing) text-xl font-semibold">
        {isLoading ? <Skeleton className="h-7 w-24" /> : value}
      </dd>
    </Card>
  );
}
