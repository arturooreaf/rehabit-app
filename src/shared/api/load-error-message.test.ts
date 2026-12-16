import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ApiError } from "@/shared/api/api-error";
import { loadErrorMessage } from "@/shared/api/load-error-message";

const genericMessage = "Algo ha ido mal. Inténtalo de nuevo más tarde.";
const serverMessage = "El servidor no responde ahora mismo. Inténtalo de nuevo en unos minutos.";

describe("loadErrorMessage", () => {
  it("never shows the english message the api wrote", () => {
    expect(loadErrorMessage(new ApiError(500, "Internal server error"))).toBe(serverMessage);
  });

  it.each([500, 502, 503])("tells the user the server is down on a %i", (status) => {
    expect(loadErrorMessage(new ApiError(status, "Service Unavailable"))).toBe(serverMessage);
  });

  it("explains a 403 as missing permission", () => {
    expect(loadErrorMessage(new ApiError(403, "Forbidden"))).toBe(
      "No tienes permiso para ver esta información.",
    );
  });

  it("explains a 404 as something that is not there", () => {
    expect(loadErrorMessage(new ApiError(404, "Patient not found"))).toBe(
      "No se ha encontrado lo que buscabas.",
    );
  });

  it("asks the user to wait on a 429", () => {
    expect(loadErrorMessage(new ApiError(429, "Too many requests"))).toBe(
      "Demasiados intentos. Espera un momento y vuelve a probar.",
    );
  });

  it("falls back to the generic message for any other api status", () => {
    expect(loadErrorMessage(new ApiError(400, "Id must be a number"))).toBe(genericMessage);
  });

  it("hides the issues of an answer the schema rejected", () => {
    const schemaResult = z.object({ id: z.int() }).safeParse({ id: "one" });

    expect(schemaResult.success).toBe(false);
    expect(loadErrorMessage(schemaResult.error)).toBe(genericMessage);
  });

  it("tells the user there is no connection when fetch itself fails", () => {
    expect(loadErrorMessage(new TypeError("Failed to fetch"))).toBe(
      "No hay conexión con el servidor. Revisa tu conexión a internet.",
    );
  });

  it.each([undefined, null, "network down", { message: "not an error" }])(
    "gives the generic message for the non-error %j",
    (rejection) => {
      expect(loadErrorMessage(rejection)).toBe(genericMessage);
    },
  );
});
