/**
 * Wrap async route handlers so rejected promises are forwarded to Express's
 * error middleware instead of crashing the process with an unhandled rejection.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
