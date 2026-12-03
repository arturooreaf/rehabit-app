import { usePatientStore } from "@/features/patients/patients.store";
import { useEffect } from "react";

function PatientPage() {
  const patients = usePatientStore((state) => state.patients);
  const isLoading = usePatientStore((state) => state.isLoading);
  const loadPatients = usePatientStore((state) => state.loadPatients);
  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  return (
    <div>
      <title>Patient · Rehabit </title>
      <h1>Today's patients</h1>
      {isLoading && <p>Loading..</p>}
      {!isLoading && patients.length === 0 && <p>No patients today</p>}
      <ul>
        {patients.map((patient) => (
          <li key={patient.id}>{patient.name}</li>
        ))}
      </ul>
    </div>
  );
}
export default PatientPage;
