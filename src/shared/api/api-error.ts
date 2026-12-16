import { z } from "zod";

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
    const body: unknown = await response.json().catch(() => null);
    const parsed = ErrorBodySchema.safeParse(body);
    if (!parsed.success) {
      return new ApiError(response.status, fallbackMessage);
    }
    const { code, message, error } = parsed.data;
    return new ApiError(response.status, message ?? error ?? fallbackMessage, code);
  }
}
