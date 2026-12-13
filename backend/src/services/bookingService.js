const Event = require("../models/Event");
const Booking = require("../models/Booking");
const { validateTickets } = require("../validators/bookingValidator");

async function bookEvent(userId, eventId, tickets) {
  validateTickets(tickets);
  const event = await Event.findById(eventId);
  event.seatsAvailable -= tickets;
  await event.save();

  return Booking.create({
    user: userId,
    event: event._id,
    tickets,
    totalPrice: event.price * tickets,
  });
}

module.exports = { bookEvent };