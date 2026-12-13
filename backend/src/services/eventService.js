const Event = require("../models/Event");
const AppError = require("../utils/AppError");
const { isDuplicateKeyError } = require("../utils/mongoErrors")
const { validateNewEvent, parseSearchFilters } = require("../validators/eventValidator");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function createEvent(input) {
  validateNewEvent(input);
  const { code, name, venue, category, date, price, seatsAvailable } = input;
  const normalizedCode = code.trim().toUpperCase();

  try {
    return await Event.create({ code: normalizedCode, name, venue, category, date, price, seatsAvailable });
  } catch (err) {
    // 11000 = MongoDB duplicate key. The unique index is the real guard,
    // so this also holds when two admins submit the same code at once.
    if (isDuplicateKeyError(err)) {
      throw new AppError(409, "DUPLICATE_EVENT_CODE", "An event with this code already exists");
    }
    throw err;
  }
}

async function searchEvents(query = {}) {
  const f = parseSearchFilters(query);

  const filter = { date: { $gt: new Date() } }; // upcoming only
  if (f.from) filter.date.$gte = f.from;
  if (f.to) filter.date.$lte = f.to;
  if (f.name) filter.name = new RegExp(escapeRegex(f.name), "i");
  if (f.venue) filter.venue = new RegExp(escapeRegex(f.venue), "i");
  if (f.category) filter.category = f.category;
  if (f.minPrice !== undefined || f.maxPrice !== undefined) {
    filter.price = {};
    if (f.minPrice !== undefined) filter.price.$gte = f.minPrice;
    if (f.maxPrice !== undefined) filter.price.$lte = f.maxPrice;
  }

  return Event.find(filter).sort({ date: 1 });
}

const listUpcoming = () => searchEvents();


module.exports = { createEvent, listUpcoming, searchEvents };