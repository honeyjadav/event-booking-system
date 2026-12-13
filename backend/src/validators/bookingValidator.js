const AppError = require("../utils/AppError");

/** Tickets must be a whole number of at least 1. A string like "2" is rejected on purpose. */
function validateTickets(tickets) {
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid ticket count", [
      { field: "tickets", message: "Tickets must be a whole number of 1 or more" },
    ]);
  }
}

module.exports = { validateTickets };