import { ApiError } from "../utils/ApiError.js";

/**
 * Reusable Zod request validator middleware.
 * Validates body/query/params before the request reaches your controller.
 *
 * Example:
 *   router.post("/", validate({ body: createSpotSchema }), createSpot);
 */
export function validate(schemas = {}) {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        const parsedQuery = schemas.query.parse(req.query);
        // Safe in Express 5: attach validated data on req.validatedQuery
        req.validatedQuery = parsedQuery;
      }
      if (schemas.params) {
        const parsedParams = schemas.params.parse(req.params);
        req.validatedParams = parsedParams;
      }
      return next();
    } catch (error) {
      if (error?.name === "ZodError") {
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
