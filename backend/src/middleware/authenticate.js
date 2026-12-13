const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");

/**
 * Reads "Authorization: Bearer <token>", verifies it, and sets req.user.
 * Errors go to next() so the central errorHandler formats them.
 */
module.exports = function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return next(new AppError(401, "UNAUTHORIZED", "Authentication required"));
  }

  let payload;
  try {
    // Pin the algorithm so a token cannot choose a weaker one
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
  } catch {
    return next(new AppError(401, "INVALID_TOKEN", "Token is invalid or expired"));
  }

  req.user = { id: payload.id, role: payload.role };
  next(); // outside the try block, so errors from later handlers aren't reported as bad tokens
};