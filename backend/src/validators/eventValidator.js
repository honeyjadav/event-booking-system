const AppError = require("../utils/AppError");
const Event = require("../models/Event");

const isNonEmptyString = (v) => typeof v === "string" && v.trim() !== "";

// seatsAvailable is deliberately missing: seats change only through book, cancel and add-seats
const UPDATABLE_FIELDS = ["code", "name", "venue", "category", "date", "price"];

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

/**
 * Turns raw query-string values into clean filters, or throws one 400 listing every problem.
 * Empty values are ignored, because a search form often sends blank fields.
 */
function parseSearchFilters(query = {}) {
  const details = [];
  const filters = {};
  const reject = (field, message) => details.push({ field, message });

  // Repeated params (?name=a&name=b) arrive as arrays, so only single strings are accepted
  const read = (field) => {
    const value = query[field];
    if (value === undefined || value === "") return undefined;
    if (typeof value !== "string") {
      reject(field, `${field} must be a single value`);
      return undefined;
    }
    return value.trim() || undefined;
  };

  for (const field of ["name", "venue"]) {
    const value = read(field);
    if (value) filters[field] = value;
  }

  const category = read("category");
  if (category) {
    if (Event.CATEGORIES.includes(category)) filters.category = category;
    else reject("category", `Category must be one of: ${Event.CATEGORIES.join(", ")}`);
  }

  for (const field of ["from", "to"]) {
    const value = read(field);
    if (!value) continue;
    if (!isValidDate(value)) {
      reject(field, `${field} must be a valid ISO date`);
      continue;
    }
    const date = new Date(value);
    // "to=2030-06-15" means "through the end of that day"
    if (field === "to" && /^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
    filters[field] = date;
  }

  for (const field of ["minPrice", "maxPrice"]) {
    const value = read(field);
    if (!value) continue;
    const number = Number(value);
    if (!Number.isFinite(number) || number < 0) {
      reject(field, `${field} must be a number of 0 or more`);
      continue;
    }
    filters[field] = number;
  }

  if (filters.from && filters.to && filters.from > filters.to) {
    reject("from", "from must not be after to");
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    reject("minPrice", "minPrice must not be above maxPrice");
  }

  if (details.length > 0) throw new AppError(400, "VALIDATION_ERROR", "Invalid search filters", details);
  return filters;
}

/** Validates only the fields that were sent. */
function validateEventUpdate(input = {}) {
  const details = UPDATABLE_FIELDS
    .filter((field) => input[field] !== undefined)
    .filter((field) => !FIELD_RULES[field].valid(input[field]))
    .map((field) => ({ field, message: FIELD_RULES[field].message }));

  if (details.length > 0) throw new AppError(400, "VALIDATION_ERROR", "Invalid event data", details);
}

module.exports = { validateNewEvent, validateEventUpdate, parseSearchFilters, UPDATABLE_FIELDS, FIELD_RULES };