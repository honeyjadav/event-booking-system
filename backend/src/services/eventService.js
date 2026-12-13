const Event = require("../models/Event");
const { validateNewEvent } = require("../validators/eventValidator");
const AppError = require("../utils/AppError");

async function createEvent(input) {
  validateNewEvent(input);
  const { code, name, venue, category, date, price, seatsAvailable } = input;

  try {
    return await Event.create({ code, name, venue, category, date, price, seatsAvailable });
  } catch (err) {
    // 11000 = MongoDB duplicate key. The unique index is the real guard,
    // so this also holds when two admins submit the same code at once.
    if (err.code === 11000) {
      throw new AppError(409, "DUPLICATE_EVENT_CODE", "An event with this code already exists");
    }
    throw err;
  }
}

module.exports = { createEvent };