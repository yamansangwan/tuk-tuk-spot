// Note: Parked for now — controllers call res.status(...).json(...) directly
// so status codes are visible right inside each controller function.
// We can switch back to these helpers later if desired.

function sendSuccess(res, { statusCode = 200, message = "OK", data = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message: message,
    data: data,
  });
}

function sendNotImplemented(res, featureName) {
  return res.status(501).json({
    success: false,
    message: `${featureName} is planned for an upcoming phase.`,
    data: null,
  });
}

module.exports = {
  sendSuccess,
  sendNotImplemented,
};
