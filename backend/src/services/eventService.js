const Event = require("../models/Event");
const { validateNewEvent } = require("../validators/eventValidator");

async function createEvent(input) {
  validateNewEvent(input);
  const { code, name, venue, category, date, price, seatsAvailable } = input;
  return Event.create({ code, name, venue, category, date, price, seatsAvailable });
}

module.exports = { createEvent };