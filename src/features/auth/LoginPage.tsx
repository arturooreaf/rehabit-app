import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation, useSearchParams } from "react-router-dom";
import { useAuthStore, type LoginOutcome } from "@/features/auth/auth.store";
import { getRedirectTarget } from "@/features/auth/redirect-target";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { AuthLayout } from "@/shared/layouts/AuthLayout";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failedOutcome, setFailedOutcome] = useState<Exclude<LoginOutcome, "ok"> | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const token = useAuthStore((state) => state.token);
  const login = useAuthStore((state) => state.login);
  const [searchParams] = useSearchParams();
  const justRegistered = searchParams.get("registered") === "1";
  const location = useLocation();
  const { t } = useTranslation(["auth", "common"]);
  const errorId = useId();
  // Only wrong credentials point at the fields; a network failure is not the user's input
  const areFieldsInvalid = failedOutcome === "invalid_credentials";
  let errorMessage = "";
  if (failedOutcome === "invalid_credentials") {
    errorMessage = t("login.invalidCredentials");
  } else if (failedOutcome === "failed") {
    errorMessage = t("common:genericError");
  }

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setFailedOutcome(null);
    setIsSubmitting(true);
    const outcome = await login(email, password);
    setIsSubmitting(false);
    // On success the token is stored and the render below redirects
    setFailedOutcome(outcome === "ok" ? null : outcome);
  }

  // A successful login stores the token, so this also covers the redirect
  // after submitting the form
  if (token) {
    return <Navigate to={getRedirectTarget(location.state)} replace />;
  }

  return (
    <AuthLayout>
      <title>{t("login.pageTitle")}</title>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <div className="flex flex-col gap-1 motion-safe:animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both">
          <h1 className="text-3xl font-bold tracking-tight">{t("login.heading")}</h1>
          <p className="text-sm text-muted-foreground">{t("login.subheading")}</p>
        </div>
        {justRegistered && (
          <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {t("login.registered")}
          </p>
        )}
        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2 motion-safe:animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both delay-100">
            <Label htmlFor="email">{t("fields.email")}</Label>
            <Input
              id="email"
              autoComplete="email"
              required
              aria-invalid={areFieldsInvalid}
              aria-describedby={errorMessage ? errorId : undefined}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2 motion-safe:animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both delay-200">
            <Label htmlFor="password">{t("fields.password")}</Label>
            <Input
              type="password"
              id="password"
              autoComplete="current-password"
              required
              aria-invalid={areFieldsInvalid}
              aria-describedby={errorMessage ? errorId : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="motion-safe:animate-in fade-in slide-in-from-bottom-4 duration-500 fill-mode-both delay-300"
          >
            {isSubmitting ? t("login.submitting") : t("login.submit")}
          </Button>

          {errorMessage && (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {errorMessage}
            </p>
          )}
        </form>
        <p className="text-center text-sm text-muted-foreground">
          {t("login.noAccount")}{" "}
          <Link
            to="/register"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            {t("login.goToRegister")}
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
