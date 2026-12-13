const Event = require("../models/Event");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");
const { validateTickets } = require("../validators/bookingValidator");
const eventService = require("./eventService");
const { assertValidId } = require("../utils/objectId");


/** Returns seats to an event. Used to undo a booking and (later) to cancel one. */
const releaseSeats = (eventId, tickets) =>
  Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: tickets } });

/**
 * Books tickets. The check ("is there room?") and the change ("take the seats")
 * happen in ONE atomic database operation, so two buyers can never take the same seat.
 */
async function bookEvent(userId, eventId, tickets) {
  validateTickets(tickets);
  assertValidId(eventId);

  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date: { $gt: new Date() }, // not started
      seatsAvailable: { $gte: tickets }, // enough seats
    },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: "after" } // return the event AFTER the update, so we have the current price
  );

  // Nothing matched: work out why, so the caller gets the right error
  if (!event) await throwBookingFailure(eventId, tickets);

  try {
    return await Booking.create({
      user: userId,
      event: event._id,
      tickets,
      totalPrice: event.price * tickets, // price at the moment of booking
    });
  } catch (err) {
    // Seats were already taken, so give them back (compensation)
    await releaseSeats(event._id, tickets);
    throw err;
  }
}

/** Always throws: 400 bad id, 404 not found, 409 started, or 409 not enough seats. */
async function throwBookingFailure(eventId) {
  const event = await eventService.findEventOrThrow(eventId);
  if (event.date <= new Date()) {
    throw new AppError(409, "EVENT_STARTED", "This event has already started");
  }
  throw new AppError(409, "NOT_ENOUGH_SEATS", `Only ${event.seatsAvailable} seats are available`);
}

/** The user's bookings, newest first, each with basic details of its event. */
const getMyBookings = (userId) =>
  Booking.find({ user: userId })
    .sort({ bookedAt: -1 })
    .populate("event", "code name venue category date");


/**
 * Cancels a booking. The status flip is ONE atomic update that only matches a
 * confirmed booking, so seats go back exactly once, even if the user double-clicks.
 */
async function cancelBooking(userId, bookingId) {
  assertValidId(bookingId);

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new AppError(404, "BOOKING_NOT_FOUND", "Booking not found");
  if (booking.user.toString() !== String(userId)) {
    throw new AppError(403, "NOT_BOOKING_OWNER", "You can only cancel your own bookings");
  }
  if (booking.status === "cancelled") throw alreadyCancelled();

  const event = await eventService.findEventOrThrow(booking.event.toString());
  if (event.date <= new Date()) {
    throw new AppError(409, "EVENT_STARTED", "This event has already started");
  }

  const cancelled = await Booking.findOneAndUpdate(
    { _id: bookingId, status: "confirmed" },
    { status: "cancelled", cancelledAt: new Date() },
    { returnDocument: "after" }
  );
  if (!cancelled) throw alreadyCancelled(); // another request cancelled it a moment ago

  try {
    await releaseSeats(booking.event, booking.tickets);
  } catch (err) {
    // Seats were not returned, so undo the cancellation to keep the data consistent
    await Booking.updateOne(
      { _id: bookingId },
      { $set: { status: "confirmed" }, $unset: { cancelledAt: 1 } }
    );
    throw err;
  }
  return cancelled;
}

const alreadyCancelled = () => new AppError(409, "ALREADY_CANCELLED", "This booking is already cancelled");
module.exports = { bookEvent, getMyBookings, cancelBooking };