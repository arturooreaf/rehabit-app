import { z } from "zod";

// The router keeps this state in the browser history, so it is read as unknown
const RedirectStateSchema = z.object({
  from: z.object({
    pathname: z.string(),
    search: z.string().optional(),
    hash: z.string().optional(),
  }),
});

export function getRedirectTarget(locationState: unknown): string {
  const defaultTarget = "/schedule";
  const parsed = RedirectStateSchema.safeParse(locationState);
  if (!parsed.success) {
    return defaultTarget;
  }
  const { pathname, search = "", hash = "" } = parsed.data.from;
  const target = `${pathname}${search}${hash}`;
  // Browsers read "//host" and "/\host" as another site, so the target is
  // resolved the way the browser would before trusting it
  const appOrigin = "http://app.invalid";
  let resolved: URL;
  try {
    resolved = new URL(target, appOrigin);
  } catch {
    return defaultTarget;
  }
  const isInsideTheApp = pathname.startsWith("/") && resolved.origin === appOrigin;
  // The router matches paths ignoring case and a trailing slash
  const isLoginPage = /^\/login\/?$/i.test(resolved.pathname);
  if (!isInsideTheApp || isLoginPage) {
    return defaultTarget;
  }
  return target;
}
