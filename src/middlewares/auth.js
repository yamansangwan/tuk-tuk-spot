const { ApiError } = require("../utils/ApiError");

// Phase 1 placeholder — real JWT cookie verification will be added in Phase 2.
function protect(_req, _res, next) {
  return next(
    new ApiError(501, "Authentication middleware will be activated in Phase 2.")
  );
}

// Role-based access check.
// Example: router.get("/reports", protect, authorize("admin"), listOpenReports);
function authorize(...allowedRoles) {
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

module.exports = {
  protect,
  authorize,
};
