const jwt = require("jsonwebtoken");

const ALGORITHM = "HS256";

exports.signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    algorithm: ALGORITHM,
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

/** Returns the payload, or throws if the token is bad or expired. */
exports.verifyToken = (token) =>
  jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });