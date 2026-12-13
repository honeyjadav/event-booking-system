const DAY = 24 * 60 * 60 * 1000;

const daysFromNow = (days) => new Date(Date.now() + days * DAY);

/** A valid event input. Override only the fields a test cares about. */
const buildEvent = (overrides = {}) => ({
  code: "ROCK-01",
  name: "Rock Night",
  venue: "City Arena",
  category: "concert",
  date: daysFromNow(7),
  price: 500,
  seatsAvailable: 100,
  ...overrides,
});

module.exports = { daysFromNow, buildEvent };