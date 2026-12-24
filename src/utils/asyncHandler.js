/**
 * Wraps async route controllers so rejected promises automatically pass
 * to the centralized error handler instead of crashing the server.
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
