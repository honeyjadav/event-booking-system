const Event = require("../models/Event");
const AppError = require("../utils/AppError");
const { isDuplicateKeyError } = require("../utils/mongoErrors")
const { validateNewEvent,validateEventUpdate, parseSearchFilters, UPDATABLE_FIELDS } = require("../validators/eventValidator");
const { assertValidId } = require("../utils/objectId");
const Booking = require("../models/Booking");

const eventNotFound = () => new AppError(404, "EVENT_NOT_FOUND", "Event not found");
const duplicateCode = () => new AppError(409, "DUPLICATE_EVENT_CODE", "An event with this code already exists");
const eventHasBookings = () => new AppError(409, "EVENT_HAS_BOOKINGS", "Cannot delete an event with confirmed bookings");

/** Validates the id and returns the event, or throws 400 / 404. */
async function findEventOrThrow(id) {
  assertValidId(id);
  const event = await Event.findById(id);
  if (!event) throw eventNotFound();
  return event;
}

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
    throw duplicateCode();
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

async function updateEvent(id, input = {}) {
  validateEventUpdate(input);

  const event = await findEventOrThrow(id);

  for (const field of UPDATABLE_FIELDS) {
    if (input[field] !== undefined) event.set(field, input[field]);
  }

  try {
    return await event.save();
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw duplicateCode();
    }
    throw err;
  }
}

async function deleteEvent(id) {
  const event = await findEventOrThrow(id);
  // Check if the event has any confirmed bookings
  const confirmedBookings = await Booking.countDocuments({ event: id, status: "confirmed" });
  if (confirmedBookings > 0) {
    throw eventHasBookings();
  }
  await event.deleteOne();
}

async function addSeats(id, seats) {
  assertValidId(id);
  if (!Number.isInteger(seats) || seats < 1) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid seat count", [
      { field: "seats", message: "Seats must be a whole number of 1 or more" },
    ]);
  }

  // $inc is atomic: the database does the addition, so parallel requests can't overwrite each other
  const event = await Event.findByIdAndUpdate(id, { $inc: { seatsAvailable: seats } }, { returnDocument: "after" });
  if (!event) throw eventNotFound();
  return event;
}

module.exports = { createEvent, listUpcoming, searchEvents, updateEvent, deleteEvent, addSeats, findEventOrThrow };