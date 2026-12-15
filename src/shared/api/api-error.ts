import { z } from "zod";

// The api answers errors as { code, message }; older endpoints still send { error }.
// Each field is read on its own so one malformed field does not hide the others,
// and an empty string is no message at all
const ErrorBodySchema = z.object({
  code: z.string().min(1).optional().catch(undefined),
  message: z.string().min(1).optional().catch(undefined),
  error: z.string().min(1).optional().catch(undefined),
});

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    const fallbackMessage = response.statusText || `Request failed with status ${response.status}`;
    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      // An empty or non-json body (a 401 from an ended session, a proxy page)
      // still has a status worth reporting
    }
    const parsed = ErrorBodySchema.safeParse(body);
    if (!parsed.success) {
      return new ApiError(response.status, fallbackMessage);
    }
    const { code, message, error } = parsed.data;
    return new ApiError(response.status, message ?? error ?? fallbackMessage, code);
  }
}
