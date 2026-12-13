const AppError = require("./AppError");

// Exactly 24 hex characters. (Mongoose's own check also accepts some 12-character strings.)
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

/** Throws 400 INVALID_ID if the value cannot be a MongoDB id. */
exports.assertValidId = (id) => {
  if (typeof id !== "string" || !OBJECT_ID_PATTERN.test(id)) {
    throw new AppError(400, "INVALID_ID", "Invalid id");
  }
};