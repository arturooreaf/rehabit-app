import { ApiError } from "@/shared/api/api-error";
import { i18n } from "@/shared/i18n";

// Only the api writes messages meant for people; a schema mismatch dumps its
// issues as json and a network failure says "Failed to fetch", neither of
// which tells the user anything
export function loadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return i18n.t("common:genericError");
}
