import { useScheduleStore } from "@/features/schedule/schedule.store";
import { useEffect } from "react";
function SchedulePage() {
  const appointments = useScheduleStore((state) => state.appointments);
  const isLoading = useScheduleStore((state) => state.isLoading);
  const loadAppointments = useScheduleStore((state) => state.loadAppointments);
  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);
  return (
    <div>
      <title>Schedule · Rehabit</title>

      <h1>Today's appointments</h1>
      {isLoading && <p>Loading…</p>}
      {!isLoading && appointments.length === 0 && <p>No appointments today</p>}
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
