const request = require("supertest");
const db = require("../helpers/db");
const app = require("../../src/app");
const Event = require("../../src/models/Event");
const User = require("../../src/models/User");
const Booking = require("../../src/models/Booking");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const { createUserWithToken, createUser } = require("../helpers/auth");

let user;
let event;

beforeAll(async () => {
  await db.connect();
  await Promise.all([Event.init(), User.init(), Booking.init()]);
});
beforeEach(async () => {
  user = await createUserWithToken("user");
  event = await Event.create(buildEvent({ price: 500, seatsAvailable: 100 }));
});
afterEach(db.clear);
afterAll(db.disconnect);

const seatsOf = async (id) => (await Event.findById(id)).seatsAvailable;

const book = (eventId, body) =>
  request(app).post(`/api/events/${eventId}/book`).set("Authorization", user.authHeader).send(body);

describe("POST /api/events/:id/book", () => {
  it("[BKG-1] returns 201 with the booking, made for the logged-in user", async () => {
    const res = await book(event.id, { tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      user: user.user.id,
      event: event.id,
      tickets: 2,
      totalPrice: 1000,
      status: "confirmed",
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(98);
  });

  it.each([[{ tickets: 0 }], [{ tickets: "2" }], [{ tickets: 1.5 }], [{}]])(
    "[BKG-3] returns 400 VALIDATION_ERROR for the body %j",
    async (body) => {
      const res = await book(event.id, body);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(await seatsOf(event.id)).toBe(100);
    }
  );

  it("[BKG-3] returns 400 when no body is sent at all", async () => {
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set("Authorization", user.authHeader);
    expect(res.status).toBe(400);
  });

  it("[BKG-4] returns 409 NOT_ENOUGH_SEATS and keeps the seats", async () => {
    const res = await book(event.id, { tickets: 101 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("NOT_ENOUGH_SEATS");
    expect(await seatsOf(event.id)).toBe(100);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it("[BKG-5] returns 409 EVENT_STARTED for a past event", async () => {
    const past = await Event.create(buildEvent({ code: "PAST", date: daysFromNow(-1) }));
    const res = await book(past.id, { tickets: 1 });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_STARTED");
  });

  it("[BKG-5] returns 404 for an unknown event and 400 for a malformed id", async () => {
    const unknown = await book("64b64c4f9d1e8a0012345678", { tickets: 1 });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("EVENT_NOT_FOUND");

    const malformed = await book("abc", { tickets: 1 });
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe("INVALID_ID");
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
    expect(await seatsOf(event.id)).toBe(100);
  });
});

describe("GET /api/bookings/me", () => {
  it("[BKG-7] returns 200 with only my bookings, newest first, with event details", async () => {
    const other = await createUser("other@test.com");
    await Booking.create({ user: user.user.id, event: event.id, tickets: 1, totalPrice: 500, bookedAt: daysFromNow(-2) });
    await Booking.create({ user: user.user.id, event: event.id, tickets: 3, totalPrice: 1500, bookedAt: daysFromNow(-1) });
    await Booking.create({ user: other.id, event: event.id, tickets: 5, totalPrice: 2500 });

    const res = await request(app).get("/api/bookings/me").set("Authorization", user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.map((b) => b.tickets)).toEqual([3, 1]);
    expect(res.body[0].event).toMatchObject({
      code: "ROCK-01",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      date: event.date.toISOString(),
    });
  });

  it("[BKG-7] returns an empty list when I have no bookings", async () => {
    const res = await request(app).get("/api/bookings/me").set("Authorization", user.authHeader);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).get("/api/bookings/me");
    expect(res.status).toBe(401);
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  let booking;
  beforeEach(async () => {
    const res = await book(event.id, { tickets: 2 }); // seats: 100 -> 98
    booking = res.body;
  });

  const cancel = (id, header = user.authHeader) =>
    request(app).post(`/api/bookings/${id}/cancel`).set("Authorization", header);

  it("[BKG-10] returns 200 with the cancelled booking and restores the seats", async () => {
    const res = await cancel(booking.id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: booking.id, status: "cancelled" });
    expect(res.body.cancelledAt).toEqual(expect.any(String));
    expect(await seatsOf(event.id)).toBe(100);
  });

  it("[BKG-10] returns 409 ALREADY_CANCELLED the second time", async () => {
    await cancel(booking.id);
    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ALREADY_CANCELLED");
    expect(await seatsOf(event.id)).toBe(100);
  });

  it("[BKG-8] returns 403 NOT_BOOKING_OWNER for another user", async () => {
    const other = await createUserWithToken("admin"); // even an admin cannot cancel someone else's booking

    const res = await cancel(booking.id, other.authHeader);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("NOT_BOOKING_OWNER");
    expect(await seatsOf(event.id)).toBe(98);
  });

  it("[BKG-9] returns 409 EVENT_STARTED after the event has started", async () => {
    await Event.updateOne({ _id: event._id }, { date: daysFromNow(-1) });

    const res = await cancel(booking.id);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_STARTED");
    expect(await seatsOf(event.id)).toBe(98);
  });

  it("[BKG-8] returns 404 for an unknown booking and 400 for a malformed id", async () => {
    const unknown = await cancel("64b64c4f9d1e8a0012345678");
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("BOOKING_NOT_FOUND");

    const malformed = await cancel("abc");
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe("INVALID_ID");
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);
    expect(res.status).toBe(401);
  });
});

