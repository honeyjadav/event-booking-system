const AppError = require("../utils/AppError");

/**
 * Allows the request only if req.user has one of the given roles.
 * Must run AFTER authenticate. Usage: router.post("/", authenticate, requireRole("admin"), handler)
 */
module.exports = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(new AppError(403, "FORBIDDEN", "You do not have permission to do this"));
  }
  next();
};