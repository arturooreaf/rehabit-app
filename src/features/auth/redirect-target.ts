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
  // "//host" is read as another site, and going back to /login would loop
  const isInsideTheApp = pathname.startsWith("/") && !pathname.startsWith("//");
  if (!isInsideTheApp || pathname === "/login") {
    return defaultTarget;
  }
  return `${pathname}${search}${hash}`;
}
