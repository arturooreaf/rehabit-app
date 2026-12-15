import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ApiError } from "@/shared/api/api-error";
import { loadErrorMessage } from "@/shared/api/load-error-message";

const genericMessage = "Algo ha ido mal. Inténtalo de nuevo más tarde.";

describe("loadErrorMessage", () => {
  it("keeps the message the api sent", () => {
    expect(loadErrorMessage(new ApiError(500, "Internal Server Error"))).toBe(
      "Internal Server Error",
    );
  });

  it("hides the issues of an answer the schema rejected", () => {
    const schemaResult = z.object({ id: z.int() }).safeParse({ id: "one" });

    expect(schemaResult.success).toBe(false);
    expect(loadErrorMessage(schemaResult.error)).toBe(genericMessage);
  });

  it("hides a network failure", () => {
    expect(loadErrorMessage(new TypeError("Failed to fetch"))).toBe(genericMessage);
  });

  it.each([undefined, null, "network down", { message: "not an error" }])(
    "gives the generic message for the non-error %j",
    (rejection) => {
      expect(loadErrorMessage(rejection)).toBe(genericMessage);
    },
  );
});
