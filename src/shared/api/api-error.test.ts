import { describe, expect, it } from "vitest";
import { ApiError } from "@/shared/api/api-error";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

describe("ApiError.fromResponse", () => {
  it("reads the code and message the api sends", async () => {
    const response = jsonResponse(409, { code: "EMAIL_TAKEN", message: "Email is registered" });

    const error = await ApiError.fromResponse(response);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
    expect(error.status).toBe(409);
    expect(error.code).toBe("EMAIL_TAKEN");
    expect(error.message).toBe("Email is registered");
  });

  it("reads the message of an older { error } body", async () => {
    const error = await ApiError.fromResponse(jsonResponse(401, { error: "Invalid credentials" }));

    expect(error.status).toBe(401);
    expect(error.code).toBeUndefined();
    expect(error.message).toBe("Invalid credentials");
  });

  it("falls back to the status text when the body is empty", async () => {
    const response = new Response(null, { status: 401, statusText: "Unauthorized" });

    const error = await ApiError.fromResponse(response);

    expect(error.status).toBe(401);
    expect(error.message).toBe("Unauthorized");
  });

  it("falls back to the status when there is no status text either", async () => {
    const error = await ApiError.fromResponse(new Response("<html>oops</html>", { status: 502 }));

    expect(error.message).toBe("Request failed with status 502");
  });

  it("ignores a json body with an unexpected shape", async () => {
    const response = jsonResponse(500, { code: 42, message: ["not", "a", "string"] });

    const error = await ApiError.fromResponse(response);

    expect(error.code).toBeUndefined();
    expect(error.message).toBe("Request failed with status 500");
  });

  it("keeps a readable message when another field has the wrong type", async () => {
    const response = jsonResponse(409, { code: 42, message: "Email is registered" });

    const error = await ApiError.fromResponse(response);

    expect(error.code).toBeUndefined();
    expect(error.message).toBe("Email is registered");
  });

  it("skips an empty message and uses the next one", async () => {
    const response = jsonResponse(400, { message: "", error: "Invalid body" });

    const error = await ApiError.fromResponse(response);

    expect(error.message).toBe("Invalid body");
  });

  it("ignores a json body that is not an object", async () => {
    const error = await ApiError.fromResponse(jsonResponse(500, "Server error"));

    expect(error.message).toBe("Request failed with status 500");
  });
});
