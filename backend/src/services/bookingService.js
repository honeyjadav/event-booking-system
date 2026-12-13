const Event = require("../models/Event");
const Booking = require("../models/Booking");
const { validateTickets } = require("../validators/bookingValidator");
const AppError = require("../utils/AppError");
const eventService = require("./eventService");

async function bookEvent(userId, eventId, tickets) {
  validateTickets(tickets);

  const event = await eventService.findEventOrThrow(eventId); // 400 INVALID_ID or 404
  if (event.date <= new Date()) {
    throw new AppError(409, "EVENT_STARTED", "This event has already started");
  }
  if (tickets > event.seatsAvailable) {
    throw new AppError(409, "NOT_ENOUGH_SEATS", `Only ${event.seatsAvailable} seats are available`);
  }

  event.seatsAvailable -= tickets;
  await event.save();
  return Booking.create({ user: userId, event: event._id, tickets, totalPrice: event.price * tickets });
}

module.exports = { bookEvent };