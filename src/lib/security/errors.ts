export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;

  constructor(message: string, statusCode = 500, code = "INTERNAL_ERROR") {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function formatSafeError(err: unknown): {
  message: string;
  code: string;
  statusCode: number;
} {
  if (err instanceof AppError) {
    return {
      message: err.message,
      code: err.code,
      statusCode: err.statusCode,
    };
  }

  if (err instanceof Error) {
    // Never leak raw Postgres/Supabase internal stack traces or secret details
    if (err.message.toLowerCase().includes("duplicate key")) {
      return {
        message: "A record with this unique identifier already exists.",
        code: "DUPLICATE_RECORD",
        statusCode: 409,
      };
    }
    if (err.message.toLowerCase().includes("row-level security")) {
      return {
        message: "You do not have permission to perform this action.",
        code: "FORBIDDEN",
        statusCode: 403,
      };
    }
  }

  return {
    message: "An unexpected server error occurred. Please try again later.",
    code: "INTERNAL_ERROR",
    statusCode: 500,
  };
}
