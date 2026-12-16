import { ApiError } from "@/shared/api/api-error";
import { i18n } from "@/shared/i18n";

export function loadErrorMessage(error: unknown): string {
  if (error instanceof TypeError) {
    return i18n.t("common:errors.offline");
  }
  if (!(error instanceof ApiError)) {
    return i18n.t("common:genericError");
  }
  if (error.status === 403) {
    return i18n.t("common:errors.forbidden");
  }
  if (error.status === 404) {
    return i18n.t("common:errors.notFound");
  }
  if (error.status === 429) {
    return i18n.t("common:errors.tooManyRequests");
  }
  if (error.status >= 500) {
    return i18n.t("common:errors.serverUnavailable");
  }
  return i18n.t("common:genericError");
}
