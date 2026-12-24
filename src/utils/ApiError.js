/**
 * Custom error class for predictable HTTP errors across controllers & middleware.
 * Example: throw new ApiError(404, "Auto stand not found");
 */
export class ApiError extends Error {
  constructor(statusCode, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
