const AppError = require("../utils/AppError");
const Event = require("../models/Event");

const isNonEmptyString = (v) => typeof v === "string" && v.trim() !== "";

// Only ISO strings (or Date objects). "12/25/2026" is ambiguous between countries, so it is rejected.
const isValidDate = (v) =>
  (v instanceof Date || (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v))) &&
  !Number.isNaN(new Date(v).getTime());

// One rule per field. Kept as a map so the update feature (EVT-6) can reuse it.
const FIELD_RULES = {
  code: { valid: isNonEmptyString, message: "Code is required" },
  name: { valid: isNonEmptyString, message: "Name is required" },
  venue: { valid: isNonEmptyString, message: "Venue is required" },
  category: {
    valid: (v) => Event.CATEGORIES.includes(v),
    message: `Category must be one of: ${Event.CATEGORIES.join(", ")}`,
  },
  date: { valid: isValidDate, message: "Date must be a valid ISO date and time" },
  price: {
    valid: (v) => typeof v === "number" && Number.isFinite(v) && v >= 0,
    message: "Price must be a number of 0 or more",
  },
  seatsAvailable: {
    valid: (v) => Number.isInteger(v) && v >= 0,
    message: "Seats available must be a whole number of 0 or more",
  },
};

/** Checks every field of a new event and throws one 400 listing all problems. */
function validateNewEvent(input = {}) {
  const details = Object.entries(FIELD_RULES)
    .filter(([field, rule]) => !rule.valid(input[field]))
    .map(([field, rule]) => ({ field, message: rule.message }));

  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid event data", details);
  }
}

module.exports = { validateNewEvent, FIELD_RULES };