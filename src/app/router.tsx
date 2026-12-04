import { createBrowserRouter, Navigate } from "react-router-dom";
import LoginPage from "@/features/auth/LoginPage";
import RegisterPage from "@/features/auth/RegisterPage";
import SchedulePage from "@/features/schedule/SchedulePage";
import { RequireAuth } from "@/features/auth/RequireAuth";
import { AppLayout } from "@/app/AppLayout";
import PatientPage from "@/features/patients/PatientsPage";

export const router = createBrowserRouter([
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },
  {
    path: "/schedule",
    element: (
      <RequireAuth>
        <AppLayout>
          <SchedulePage />
        </AppLayout>
      </RequireAuth>
    ),
  },
  {
    path: "/patients",
    element: (
      <RequireAuth>
        <AppLayout>
          <PatientPage />
        </AppLayout>
      </RequireAuth>
    ),
  },
  { path: "*", element: <Navigate to="/login" replace /> },
]);
