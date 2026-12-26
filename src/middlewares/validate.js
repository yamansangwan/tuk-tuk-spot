const { ApiError } = require("../utils/ApiError");

// Note: Zod validation middleware is parked for now.
// In Phase 2–3 we will use classic Mongoose validation (required, trim, etc.)
// and manual checks inside controllers. We can activate this later as an upgrade.
function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.validatedQuery = schemas.query.parse(req.query);
      }
      if (schemas.params) {
        req.validatedParams = schemas.params.parse(req.params);
      }
      return next();
    } catch (error) {
      if (error && error.name === "ZodError") {
        const issues = error.issues || error.errors || [];
        const details = issues.map((err) => ({
          field: err.path.join("."),
          message: err.message,
        }));
        return next(new ApiError(400, "Validation failed.", details));
      }
      return next(error);
    }
  };
}

module.exports = {
  validate,
};
