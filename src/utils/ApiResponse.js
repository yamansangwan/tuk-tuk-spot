/**
 * Standardizes every API JSON response so the React frontend
 * always knows what shape to expect.
 */
export function sendSuccess(res, { statusCode = 200, message = "OK", data = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

export function sendNotImplemented(res, featureName) {
  return res.status(501).json({
    success: false,
    message: `${featureName} is planned for an upcoming phase.`,
    data: null,
  });
}
