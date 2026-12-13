const AppError = require("../utils/AppError");

const body = (code, message, details = []) => ({ error: { code, message, details } });

/**
 * One place that turns every error into the standard JSON format.
 * Express recognises an error handler by its 4 arguments, so keep `next`.
 */
// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(body(err.code, err.message, err.details));
  }

  // Thrown by express.json() when the request body is not valid JSON
  if (err.type === "entity.parse.failed") {
    return res.status(400).json(body("VALIDATION_ERROR", "Request body is not valid JSON"));
  }

  // Unknown error: log it for us, but never leak details to the client
  console.error(err);
  return res.status(500).json(body("INTERNAL_ERROR", "Something went wrong"));
};