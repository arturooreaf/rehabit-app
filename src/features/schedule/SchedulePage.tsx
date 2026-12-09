import { useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useScheduleStore } from "@/features/schedule/schedule.store";
import { formatLongDate, isSameDay } from "@/features/schedule/schedule.time";
import { Button } from "@/shared/components/ui/button";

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

  const isToday = isSameDay(selectedDate, new Date());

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

export default SchedulePage;
