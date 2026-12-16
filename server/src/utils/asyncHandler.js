/**
 * Wraps an async Express route handler so rejected promises
 * are forwarded directly to the centralized error middleware.
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
