import { useEffect } from "react";
import { Users } from "lucide-react";
import { usePatientStore } from "@/features/patients/patients.store";
import { Badge } from "@/shared/components/ui/badge";
import { Card, CardContent } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

const LOADING_ROWS = 5;

function getInitials(fullName: string): string {
  const words = fullName.split(" ");
  const first = words[0]?.[0] ?? "";
  const second = words[1]?.[0] ?? "";
  return (first + second).toUpperCase();
}

function PatientsPage() {
  const patients = usePatientStore((state) => state.patients);
  const isLoading = usePatientStore((state) => state.isLoading);
  const loadPatients = usePatientStore((state) => state.loadPatients);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const isEmpty = !isLoading && patients.length === 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <title>Patients · Rehabit</title>

      <header className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Patients</h1>
          <p className="text-sm text-muted-foreground">Your active caseload</p>
        </div>
        {!isLoading && (
          <span className="text-sm text-muted-foreground">{patients.length} patients</span>
        )}
      </header>

      <Card>
        <CardContent>
          {isEmpty ? (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <Users className="size-10" />
              <p>No patients yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="w-20">Age</TableHead>
                  <TableHead>Diagnosis</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: LOADING_ROWS }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Skeleton className="h-8 w-48" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-4 w-8" />
                        </TableCell>
                        <TableCell>
                          <Skeleton className="h-5 w-32" />
                        </TableCell>
                      </TableRow>
                    ))
                  : patients.map((patient) => (
                      <TableRow key={patient.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                              {getInitials(patient.name)}
                            </span>
                            <span className="font-medium">{patient.name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{patient.age}</TableCell>
                        <TableCell>
                          {patient.diagnosis ? (
                            <Badge variant="secondary">{patient.diagnosis}</Badge>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default PatientsPage;
