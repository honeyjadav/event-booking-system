/**
 * An error that carries an HTTP status and a stable code.
 * Services throw it; the errorHandler middleware turns it into JSON.
 */
class AppError extends Error {
  constructor(statusCode, code, message, details = []) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

module.exports = AppError;