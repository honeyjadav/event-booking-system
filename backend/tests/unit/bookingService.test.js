const mongoose = require("mongoose");
const db = require("../helpers/db");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const { createUser } = require("../helpers/auth");
const Event = require("../../src/models/Event");
const User = require("../../src/models/User");
const Booking = require("../../src/models/Booking");
const eventService = require("../../src/services/eventService");
const bookingService = require("../../src/services/bookingService");

beforeAll(async () => {
  await db.connect();
  await db.clear();
  await Promise.all([Event.init(), User.init(), Booking.init()]);
});
afterEach(async () => {
  jest.restoreAllMocks(); // undo any spy a test installed
  await db.clear();
});
afterAll(db.disconnect);

let buyer;
let event;
beforeEach(async () => {
  buyer = await createUser();
  event = await Event.create(buildEvent({ price: 500, seatsAvailable: 100 }));
});

const seatsOf = async (id) => (await Event.findById(id)).seatsAvailable;

describe("bookingService.bookEvent", () => {
  it("[BKG-1] stores the booking record and lowers the seats", async () => {
    const booking = await bookingService.bookEvent(buyer.id, event.id, 2);

    expect(booking.user.toString()).toBe(buyer.id);
    expect(booking.event.toString()).toBe(event.id);
    expect(booking).toMatchObject({ tickets: 2, totalPrice: 1000, status: "confirmed" });
    expect(Date.now() - booking.bookedAt.getTime()).toBeLessThan(5000);
    expect(await seatsOf(event.id)).toBe(98);
    expect(await Booking.countDocuments()).toBe(1);
  });

  it("[BKG-1] allows booking exactly the remaining seats", async () => {
    await bookingService.bookEvent(buyer.id, event.id, 100);
    expect(await seatsOf(event.id)).toBe(0);
  });

  it("[BKG-2] keeps the old total price after the event price changes", async () => {
    const booking = await bookingService.bookEvent(buyer.id, event.id, 2);

    await eventService.updateEvent(event.id, { price: 750 });

    const saved = await Booking.findById(booking.id);
    expect(saved.totalPrice).toBe(1000);
  });
});

describe("bookEvent ticket count", () => {
  it.each([[undefined], [null], [0], [-1], [1.5], ["2"], ["abc"], [NaN]])(
    "[BKG-3] rejects tickets = %p with 400 and changes nothing",
    async (tickets) => {
      await expect(bookingService.bookEvent(buyer.id, event.id, tickets)).rejects.toMatchObject({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: [expect.objectContaining({ field: "tickets" })],
      });
      expect(await seatsOf(event.id)).toBe(100);
      expect(await Booking.countDocuments()).toBe(0);
    }
  );
});

describe("bookEvent seat limit", () => {
  it("[BKG-4] rejects more tickets than seats with 409 and changes nothing", async () => {
    const small = await Event.create(buildEvent({ code: "SMALL", seatsAvailable: 3 }));

    await expect(bookingService.bookEvent(buyer.id, small.id, 4)).rejects.toMatchObject({
      statusCode: 409,
      code: "NOT_ENOUGH_SEATS",
    });
    expect(await seatsOf(small.id)).toBe(3);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("[BKG-4] rejects any booking of a sold-out event", async () => {
    const soldOut = await Event.create(buildEvent({ code: "FULL", seatsAvailable: 0 }));

    await expect(bookingService.bookEvent(buyer.id, soldOut.id, 1)).rejects.toMatchObject({
      statusCode: 409,
      code: "NOT_ENOUGH_SEATS",
    });
  });
});

describe("bookEvent event checks", () => {
  it("[BKG-5] rejects a past event with 409 EVENT_STARTED and changes nothing", async () => {
    const past = await Event.create(buildEvent({ code: "PAST", date: daysFromNow(-1) }));

    await expect(bookingService.bookEvent(buyer.id, past.id, 1)).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_STARTED",
    });
    expect(await seatsOf(past.id)).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("[BKG-5] reports EVENT_STARTED, not NOT_ENOUGH_SEATS, for a past sold-out event", async () => {
    const past = await Event.create(buildEvent({ code: "OLD", date: daysFromNow(-1), seatsAvailable: 0 }));
    await expect(bookingService.bookEvent(buyer.id, past.id, 1)).rejects.toMatchObject({
      code: "EVENT_STARTED",
    });
  });

  it("[BKG-5] returns 404 EVENT_NOT_FOUND for an unknown event", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    await expect(bookingService.bookEvent(buyer.id, unknownId, 1)).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });

  it("[BKG-5] returns 400 INVALID_ID for a malformed event id", async () => {
    await expect(bookingService.bookEvent(buyer.id, "abc", 1)).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_ID",
    });
  });
});

describe("bookEvent under load", () => {
  it("[BKG-6] never oversells when 10 users book the last 5 seats at once", async () => {
    const scarce = await Event.create(buildEvent({ code: "SCARCE", seatsAvailable: 5 }));
    const buyers = await Promise.all(
      Array.from({ length: 10 }, (_, i) => createUser(`buyer${i}@test.com`))
    );

    const results = await Promise.allSettled(
      buyers.map((b) => bookingService.bookEvent(b.id, scarce.id, 1))
    );

    const succeeded = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected");
    expect(succeeded).toHaveLength(5);
    expect(failed).toHaveLength(5);
    failed.forEach((r) => expect(r.reason.code).toBe("NOT_ENOUGH_SEATS"));
    expect(await seatsOf(scarce.id)).toBe(0);
    expect(await Booking.countDocuments({ event: scarce.id })).toBe(5);
  });

  it("[BKG-6] puts the seats back if saving the booking fails", async () => {
    jest.spyOn(Booking, "create").mockRejectedValueOnce(new Error("database went away"));

    await expect(bookingService.bookEvent(buyer.id, event.id, 3)).rejects.toThrow("database went away");

    expect(await seatsOf(event.id)).toBe(100);
  });
});

describe("bookingService.getMyBookings", () => {
  const record = (user, overrides = {}) =>
    Booking.create({ user: user.id, event: event.id, tickets: 1, totalPrice: 500, ...overrides });

  it("[BKG-7] returns only the user's own bookings, newest first", async () => {
    const other = await createUser("other@test.com");
    const older = await record(buyer, { bookedAt: daysFromNow(-2) });
    const newer = await record(buyer, { bookedAt: daysFromNow(-1) });
    await record(other);

    const bookings = await bookingService.getMyBookings(buyer.id);

    expect(bookings.map((b) => b.id)).toEqual([newer.id, older.id]);
  });

  it("[BKG-7] includes cancelled bookings", async () => {
    await record(buyer, { status: "cancelled" });
    const bookings = await bookingService.getMyBookings(buyer.id);
    expect(bookings.map((b) => b.status)).toEqual(["cancelled"]);
  });

  it("[BKG-7] includes basic event details but not price or seats", async () => {
    await record(buyer);

    const [booking] = await bookingService.getMyBookings(buyer.id);

    expect(booking.event).toMatchObject({
      code: "ROCK-01",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
    });
    expect(booking.event.date).toEqual(event.date);
    expect(booking.event.price).toBeUndefined();
    expect(booking.event.seatsAvailable).toBeUndefined();
  });

  it("[BKG-7] returns an empty array when the user has no bookings", async () => {
    expect(await bookingService.getMyBookings(buyer.id)).toEqual([]);
  });
});

describe("bookingService.cancelBooking", () => {
  let booking;
  beforeEach(async () => {
    booking = await bookingService.bookEvent(buyer.id, event.id, 2); // seats: 100 -> 98
  });

  it("[BKG-10] marks the booking cancelled and gives the seats back", async () => {
    const cancelled = await bookingService.cancelBooking(buyer.id, booking.id);

    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.cancelledAt).toBeInstanceOf(Date);
    expect(await seatsOf(event.id)).toBe(100);
    expect((await Booking.findById(booking.id)).status).toBe("cancelled");
  });

  it("[BKG-8] returns 404 BOOKING_NOT_FOUND for an unknown id", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    await expect(bookingService.cancelBooking(buyer.id, unknownId)).rejects.toMatchObject({
      statusCode: 404,
      code: "BOOKING_NOT_FOUND",
    });
  });

  it("[BKG-8] returns 400 INVALID_ID for a malformed id", async () => {
    await expect(bookingService.cancelBooking(buyer.id, "abc")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_ID",
    });
  });

  it("[BKG-8] returns 403 NOT_BOOKING_OWNER for someone else's booking and changes nothing", async () => {
    const other = await createUser("other@test.com");

    await expect(bookingService.cancelBooking(other.id, booking.id)).rejects.toMatchObject({
      statusCode: 403,
      code: "NOT_BOOKING_OWNER",
    });
    expect((await Booking.findById(booking.id)).status).toBe("confirmed");
    expect(await seatsOf(event.id)).toBe(98);
  });

  it("[BKG-9] returns 409 EVENT_STARTED once the event has started, and changes nothing", async () => {
    await Event.updateOne({ _id: event._id }, { date: daysFromNow(-1) });

    await expect(bookingService.cancelBooking(buyer.id, booking.id)).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_STARTED",
    });
    expect((await Booking.findById(booking.id)).status).toBe("confirmed");
    expect(await seatsOf(event.id)).toBe(98);
  });
    it("[BKG-10] returns 409 ALREADY_CANCELLED on a second cancel and restores seats only once", async () => {
    await bookingService.cancelBooking(buyer.id, booking.id);

    await expect(bookingService.cancelBooking(buyer.id, booking.id)).rejects.toMatchObject({
      statusCode: 409,
      code: "ALREADY_CANCELLED",
    });
    expect(await seatsOf(event.id)).toBe(100); // not 102
  });

  it("[BKG-8] checks the owner first, so strangers learn nothing about a booking's status", async () => {
    const other = await createUser("other@test.com");
    await bookingService.cancelBooking(buyer.id, booking.id);

    await expect(bookingService.cancelBooking(other.id, booking.id)).rejects.toMatchObject({
      code: "NOT_BOOKING_OWNER",
    });
  });

  it("[BKG-10] restores seats only once when the same booking is cancelled twice at the same moment", async () => {
    const results = await Promise.allSettled([
      bookingService.cancelBooking(buyer.id, booking.id),
      bookingService.cancelBooking(buyer.id, booking.id),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const rejected = results.find((r) => r.status === "rejected");
    expect(rejected.reason.code).toBe("ALREADY_CANCELLED");
    expect(await seatsOf(event.id)).toBe(100);
  });

  it("[BKG-10] keeps the booking confirmed if giving the seats back fails", async () => {
    jest.spyOn(Event, "updateOne").mockRejectedValueOnce(new Error("database went away"));

    await expect(bookingService.cancelBooking(buyer.id, booking.id)).rejects.toThrow("database went away");

    const saved = await Booking.findById(booking.id);
    expect(saved.status).toBe("confirmed");
    expect(saved.cancelledAt).toBeUndefined();
    expect(await seatsOf(event.id)).toBe(98);
  });
});