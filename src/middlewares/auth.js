import { ApiError } from "../utils/ApiError.js";

/**
 * Verifies the user's JWT from the HttpOnly access cookie.
 * Phase 1 placeholder — real JWT verification + user lookup will be wired in Phase 2.
 */
export function protect(_req, _res, next) {
  return next(
    new ApiError(501, "Authentication middleware will be activated in Phase 2.")
  );
}

/**
 * Role-based access control middleware.
 * Example: router.get("/reports", protect, authorize("admin"), listReports);
 */
export function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required."));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, "You do not have permission to perform this action.")
      );
    }
    return next();
  };
}
