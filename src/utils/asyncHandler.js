// Note: Parked for now — controllers use plain try/catch blocks directly
// so every request flow is easy to read and debug.
// We can switch back to this wrapper later if desired.

function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = {
  asyncHandler,
};
