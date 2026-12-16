import { useEffect } from "react";
import { CircleAlert, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getInitials } from "@/features/patients/patient-initials";
import { usePatientStore } from "@/features/patients/patients.store";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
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

export function PatientsPage() {
  const patients = usePatientStore((state) => state.patients);
  const status = usePatientStore((state) => state.status);
  const errorMessage = usePatientStore((state) => state.errorMessage);
  const loadPatients = usePatientStore((state) => state.loadPatients);
  const { t } = useTranslation(["patients", "common"]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const loadingRows = 5;
  // idle counts as loading so the empty state does not flash before the first answer
  const isLoading = status === "idle" || status === "loading";
  const isEmpty = status === "success" && patients.length === 0;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-6 py-6 lg:px-8">
      <title>{t("pageTitle")}</title>

      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{t("heading")}</h1>
          <p className="text-sm text-muted-foreground">{t("subheading")}</p>
        </div>
        {status === "success" && (
          <span className="text-sm text-muted-foreground">
            {t("count", { count: patients.length })}
          </span>
        )}
      </header>

      <Card aria-busy={isLoading}>
        <CardContent>
          {/* Kept mounted so screen readers hear the text change instead of a new node appearing */}
          <p role="status" className="sr-only">
            {isLoading ? t("common:loading") : ""}
          </p>
          {status === "error" ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 py-12 text-center text-muted-foreground"
            >
              <CircleAlert className="size-10 text-destructive" />
              <div>
                <p className="font-medium text-foreground">{t("loadError")}</p>
                <p className="text-sm">{errorMessage}</p>
              </div>
              <Button variant="outline" onClick={() => void loadPatients()}>
                {t("common:retry")}
              </Button>
            </div>
          ) : isEmpty ? (
            <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
              <Users className="size-10" />
              <p>{t("empty")}</p>
            </div>
          ) : (
            <Table aria-label={t("heading")}>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.name")}</TableHead>
                  <TableHead className="w-20">{t("columns.age")}</TableHead>
                  <TableHead>{t("columns.diagnosis")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading
                  ? Array.from({ length: loadingRows }, (_, index) => (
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
                            <span
                              aria-hidden="true"
                              className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary"
                            >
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
