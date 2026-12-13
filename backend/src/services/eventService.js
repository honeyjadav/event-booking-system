const Event = require("../models/Event");

async function createEvent(input) {
  // Pick fields on purpose, so nothing unexpected (like _id) can be sent in
  const { code, name, venue, category, date, price, seatsAvailable } = input;
  return Event.create({ code, name, venue, category, date, price, seatsAvailable });
}

module.exports = { createEvent };