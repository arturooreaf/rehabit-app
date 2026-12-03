import type { ReactNode } from "react";
import { useAuthStore } from "@/features/auth/auth.store";
import { Navigate } from "react-router-dom";
interface RequireAuthProps {
  children: ReactNode;
}
export function RequireAuth({ children }: RequireAuthProps) {
  const token = useAuthStore((state) => state.token);

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
