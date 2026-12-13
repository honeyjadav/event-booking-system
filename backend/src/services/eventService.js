const Event = require("../models/Event");
const { validateNewEvent } = require("../validators/eventValidator");
const AppError = require("../utils/AppError");
const { isDuplicateKeyError } = require("../utils/mongoErrors")

async function createEvent(input) {
  validateNewEvent(input);
  const { code, name, venue, category, date, price, seatsAvailable } = input;

  try {
    return await Event.create({ code, name, venue, category, date, price, seatsAvailable });
  } catch (err) {
    // 11000 = MongoDB duplicate key. The unique index is the real guard,
    // so this also holds when two admins submit the same code at once.
    if (isDuplicateKeyError(err)) {
      throw new AppError(409, "DUPLICATE_EVENT_CODE", "An event with this code already exists");
    }
    throw err;
  }
}

async function listUpcoming() {
  return Event.find({ date: { $gt: new Date() } }).sort({ date: 1 });
}

module.exports = { createEvent, listUpcoming };