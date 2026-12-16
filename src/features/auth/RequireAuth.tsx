import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/features/auth/auth.store";

interface RequireAuthProps {
  children: ReactNode;
}

export function RequireAuth({ children }: RequireAuthProps) {
  const token = useAuthStore((state) => state.token);
  const sessionRestore = useAuthStore((state) => state.sessionRestore);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const location = useLocation();
  const { t } = useTranslation("auth");

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  if (token) {
    return children;
  }

  if (sessionRestore !== "finished") {
    return (
      <p role="status" className="p-6 text-sm text-muted-foreground">
        {t("restoringSession")}
      </p>
    );
  }

  // The login page sends the user back here once the session starts
  return <Navigate to="/login" replace state={{ from: location }} />;
}
