const AppError = require("../utils/AppError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Throws a 400 AppError listing every invalid field. */
function validateRegistration({ name, email, password } = {}) {
  const details = [];
  if (typeof name !== "string" || !name.trim()) {
    details.push({ field: "name", message: "Name is required" });
  }
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    details.push({ field: "email", message: "A valid email is required" });
  }
  if (typeof password !== "string" || password.length < 8) {
    details.push({ field: "password", message: "Password must be at least 8 characters" });
  }
  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid registration data", details);
  }
}

/** Throws a 400 AppError if email or password is missing. */
function validateLogin({ email, password } = {}) {
  const details = [];
  if (typeof email !== "string" || !email.trim()) {
    details.push({ field: "email", message: "Email is required" });
  }
  if (typeof password !== "string" || !password) {
    details.push({ field: "password", message: "Password is required" });
  }
  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid login data", details);
  }
}

module.exports = { validateRegistration, validateLogin };