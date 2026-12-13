const db = require("../helpers/db");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const Event = require("../../src/models/Event");
const eventService = require("../../src/services/eventService");
const { seedSearchEvents } = require("../helpers/seed");
const mongoose = require("mongoose");
const Booking = require("../../src/models/Booking");

beforeAll(async () => {
  await db.connect();
  await db.clear();
  await Event.init(); // makes sure the unique index on `code` exists
});
afterEach(db.clear);
afterAll(db.disconnect);

describe("eventService.createEvent", () => {
  it("[EVT-1] saves the event and returns it", async () => {
    const input = buildEvent();

    const event = await eventService.createEvent(input);

    expect(event).toMatchObject({
      code: "ROCK-01",
      name: "Rock Night",
      venue: "City Arena",
      category: "concert",
      price: 500,
      seatsAvailable: 100,
    });
    expect(await Event.countDocuments()).toBe(1);
  });

  it("[EVT-1] trims and uppercases the code", async () => {
    const event = await eventService.createEvent(buildEvent({ code: "  rock-01 " }));
    expect(event.code).toBe("ROCK-01");
  });

  it("[EVT-1] accepts a date in the past", async () => {
    const event = await eventService.createEvent(buildEvent({ date: daysFromNow(-3) }));
    expect(event.id).toBeDefined();
  });

  it("[EVT-1] serialises with `id` and without `_id` or `__v`", async () => {
    const json = (await eventService.createEvent(buildEvent())).toJSON();
    expect(json.id).toEqual(expect.any(String));
    expect(json._id).toBeUndefined();
    expect(json.__v).toBeUndefined();
  });
});

describe("eventService.createEvent validation", () => {
  it.each([
    ["code", { code: "" }],
    ["code", { code: "   " }],
    ["code", { code: undefined }],
    ["name", { name: "" }],
    ["venue", { venue: undefined }],
    ["category", { category: "party" }],
    ["category", { category: undefined }],
    ["date", { date: "not-a-date" }],
    ["date", { date: "12/25/2026" }], // ambiguous format, so only ISO strings are accepted
    ["date", { date: undefined }],
    ["price", { price: -1 }],
    ["price", { price: "100" }],
    ["price", { price: NaN }],
    ["price", { price: undefined }],
    ["seatsAvailable", { seatsAvailable: -1 }],
    ["seatsAvailable", { seatsAvailable: 2.5 }],
    ["seatsAvailable", { seatsAvailable: "10" }],
    ["seatsAvailable", { seatsAvailable: undefined }],
  ])("[EVT-3] rejects an invalid %s", async (field, override) => {
    await expect(eventService.createEvent(buildEvent(override))).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
    expect(await Event.countDocuments()).toBe(0);
  });

  it("[EVT-3] reports every bad field at once", async () => {
    await expect(eventService.createEvent({})).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining(
        ["code", "name", "venue", "category", "date", "price", "seatsAvailable"].map((field) =>
          expect.objectContaining({ field })
        )
      ),
    });
  });

  // Boundary guards: these already pass, and they stop a future change from being too strict
  it("[EVT-3] allows a free event (price 0) and a zero-seat event", async () => {
    const event = await eventService.createEvent(buildEvent({ price: 0, seatsAvailable: 0 }));
    expect(event).toMatchObject({ price: 0, seatsAvailable: 0 });
  });

  it("[EVT-3] accepts an ISO date string", async () => {
    const event = await eventService.createEvent(buildEvent({ date: "2030-05-01T18:30:00.000Z" }));
    expect(event.date.toISOString()).toBe("2030-05-01T18:30:00.000Z");
  });
});

describe("eventService.createEvent duplicate code", () => {
  it("[EVT-2] rejects an event whose code already exists", async () => {
    await eventService.createEvent(buildEvent());

    await expect(
      eventService.createEvent(buildEvent({ name: "Another show" }))
    ).rejects.toMatchObject({ statusCode: 409, code: "DUPLICATE_EVENT_CODE" });

    expect(await Event.countDocuments()).toBe(1);
  });

  it("[EVT-2] treats codes as the same ignoring case and spaces", async () => {
    await eventService.createEvent(buildEvent({ code: "ROCK-01" }));

    await expect(
      eventService.createEvent(buildEvent({ code: "  rock-01 " }))
    ).rejects.toMatchObject({ statusCode: 409, code: "DUPLICATE_EVENT_CODE" });
  });

  it("[EVT-2] allows different codes", async () => {
    await eventService.createEvent(buildEvent({ code: "ROCK-01" }));
    await eventService.createEvent(buildEvent({ code: "ROCK-02" }));
    expect(await Event.countDocuments()).toBe(2);
  });
});

describe("eventService.listUpcoming", () => {
  it("[EVT-4] returns only events that have not started", async () => {
    await Event.create([
      buildEvent({ code: "PAST", date: daysFromNow(-1) }),
      buildEvent({ code: "FUTURE", date: daysFromNow(1) }),
    ]);

    const events = await eventService.listUpcoming();

    expect(events.map((e) => e.code)).toEqual(["FUTURE"]);
  });

  it("[EVT-4] sorts by date, soonest first", async () => {
    await Event.create([
      buildEvent({ code: "C", date: daysFromNow(5) }),
      buildEvent({ code: "A", date: daysFromNow(1) }),
      buildEvent({ code: "B", date: daysFromNow(3) }),
    ]);

    const events = await eventService.listUpcoming();

    expect(events.map((e) => e.code)).toEqual(["A", "B", "C"]);
  });

  it("[EVT-4] still lists sold-out events", async () => {
    await Event.create(buildEvent({ code: "FULL", seatsAvailable: 0 }));
    const events = await eventService.listUpcoming();
    expect(events.map((e) => e.code)).toEqual(["FULL"]);
  });

  it("[EVT-4] returns an empty array when nothing is upcoming", async () => {
    expect(await eventService.listUpcoming()).toEqual([]);
  });
});

describe("eventService.searchEvents", () => {
  const codes = (events) => events.map((e) => e.code);
  beforeEach(seedSearchEvents);

  it("[EVT-5] with no filters behaves like the upcoming list", async () => {
    expect(codes(await eventService.searchEvents())).toEqual(["ROCK", "JAZZ", "TECH"]);
  });

  it("[EVT-5] ignores empty filter values", async () => {
    const result = await eventService.searchEvents({ name: "", category: "", minPrice: "" });
    expect(codes(result)).toEqual(["ROCK", "JAZZ", "TECH"]);
  });

  it("[EVT-5] matches name partially, ignoring case, and never returns past events", async () => {
    expect(codes(await eventService.searchEvents({ name: "rock" }))).toEqual(["ROCK"]);
  });

  it("[EVT-5] matches venue partially, ignoring case", async () => {
    expect(codes(await eventService.searchEvents({ venue: "BLUE" }))).toEqual(["JAZZ"]);
  });

  it("[EVT-5] filters by exact category", async () => {
    expect(codes(await eventService.searchEvents({ category: "conference" }))).toEqual(["TECH"]);
  });

  it("[EVT-5] filters by price range, inclusive at both ends", async () => {
    const result = await eventService.searchEvents({ minPrice: "300", maxPrice: "500" });
    expect(codes(result)).toEqual(["ROCK", "JAZZ"]);
  });

  it("[EVT-5] accepts only minPrice or only maxPrice", async () => {
    expect(codes(await eventService.searchEvents({ minPrice: "1000" }))).toEqual(["TECH"]);
    expect(codes(await eventService.searchEvents({ maxPrice: "300" }))).toEqual(["JAZZ"]);
  });

  it("[EVT-5] filters by date range, inclusive at both ends", async () => {
    const rock = await Event.findOne({ code: "ROCK" });
    const iso = rock.date.toISOString();
    expect(codes(await eventService.searchEvents({ from: iso, to: iso }))).toEqual(["ROCK"]);
  });

  it("[EVT-5] treats a date-only `to` as the end of that day", async () => {
    await Event.create(buildEvent({ code: "EVENING", date: "2030-06-15T18:00:00.000Z" }));

    const sameDay = await eventService.searchEvents({ from: "2030-06-15", to: "2030-06-15" });
    expect(codes(sameDay)).toEqual(["EVENING"]);

    const dayBefore = await eventService.searchEvents({ to: "2030-06-14" });
    expect(codes(dayBefore)).not.toContain("EVENING");
  });

  it("[EVT-5] combines all filters with AND", async () => {
    const result = await eventService.searchEvents({ category: "concert", maxPrice: "400" });
    expect(codes(result)).toEqual(["JAZZ"]);
  });

  it("[EVT-5] treats text filters as plain text, not as a regex", async () => {
    expect(await eventService.searchEvents({ name: ".*" })).toEqual([]);
  });

  it.each([
    ["from", { from: "not-a-date" }],
    ["to", { to: "nope" }],
    ["minPrice", { minPrice: "abc" }],
    ["maxPrice", { maxPrice: "-5" }],
    ["category", { category: "party" }],
    ["name", { name: ["a", "b"] }], // ?name=a&name=b
    ["from", { from: "2030-06-15", to: "2030-06-01" }], // from is after to
    ["minPrice", { minPrice: "500", maxPrice: "100" }], // min is above max
  ])("[EVT-5] rejects a bad %s filter with 400", async (field, query) => {
    await expect(eventService.searchEvents(query)).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
  });
});

describe("eventService.updateEvent", () => {
  let event;
  beforeEach(async () => {
    event = await eventService.createEvent(buildEvent());
  });

  it("[EVT-6] changes only the fields that were sent", async () => {
    const updated = await eventService.updateEvent(event.id, { name: "Rock Night 2", price: 650 });

    expect(updated).toMatchObject({ name: "Rock Night 2", price: 650, venue: "City Arena", code: "ROCK-01" });
    const saved = await Event.findById(event.id);
    expect(saved).toMatchObject({ name: "Rock Night 2", price: 650 });
  });

  it("[EVT-6] ignores seatsAvailable and unknown fields", async () => {
    const updated = await eventService.updateEvent(event.id, { seatsAvailable: 999, foo: "bar", name: "X" });

    expect(updated.name).toBe("X");
    expect(updated.seatsAvailable).toBe(100);
    expect(updated.toJSON().foo).toBeUndefined();
  });

  it("[EVT-6] trims and uppercases a new code", async () => {
    const updated = await eventService.updateEvent(event.id, { code: "  new-01 " });
    expect(updated.code).toBe("NEW-01");
  });

  it("[EVT-2] allows an event to keep its own code", async () => {
    const updated = await eventService.updateEvent(event.id, { code: "rock-01", name: "Same code" });
    expect(updated.name).toBe("Same code");
  });

  it("[EVT-2] rejects the code of a different event with 409", async () => {
    await eventService.createEvent(buildEvent({ code: "ROCK-02" }));

    await expect(eventService.updateEvent(event.id, { code: "rock-02" })).rejects.toMatchObject({
      statusCode: 409,
      code: "DUPLICATE_EVENT_CODE",
    });
    expect((await Event.findById(event.id)).code).toBe("ROCK-01");
  });

  it.each([
    ["code", { code: "  " }],
    ["name", { name: "" }],
    ["category", { category: "party" }],
    ["price", { price: -5 }],
    ["price", { price: null }],
    ["date", { date: "nope" }],
  ])("[EVT-3] rejects an invalid %s with 400", async (field, input) => {
    await expect(eventService.updateEvent(event.id, input)).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
  });

  it("[EVT-6] returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    await expect(eventService.updateEvent(unknownId, { name: "X" })).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });

  it("[EVT-6] returns 400 INVALID_ID for a malformed id", async () => {
    await expect(eventService.updateEvent("abc", { name: "X" })).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_ID",
    });
  });
});

describe("eventService.deleteEvent", () => {
  it("[EVT-7] removes the event", async () => {
    const event = await eventService.createEvent(buildEvent());

    await eventService.deleteEvent(event.id);

    expect(await Event.countDocuments()).toBe(0);
  });

  it("[EVT-7] returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    await expect(eventService.deleteEvent(unknownId)).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });

  it("[EVT-7] returns 400 INVALID_ID for a malformed id", async () => {
    await expect(eventService.deleteEvent("abc")).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_ID",
    });
  });

    it("[EVT-7] refuses to delete an event that has confirmed bookings", async () => {
    const event = await eventService.createEvent(buildEvent());
    await Booking.create({ user: new mongoose.Types.ObjectId(), event: event.id, tickets: 1, totalPrice: 500 });

    await expect(eventService.deleteEvent(event.id)).rejects.toMatchObject({
      statusCode: 409,
      code: "EVENT_HAS_BOOKINGS",
    });
    expect(await Event.countDocuments()).toBe(1);
  });

  // Guard: cancelled bookings must not block deletion (this one passes already)
  it("[EVT-7] still deletes an event whose bookings are all cancelled", async () => {
    const event = await eventService.createEvent(buildEvent());
    await Booking.create({
      user: new mongoose.Types.ObjectId(),
      event: event.id,
      tickets: 1,
      totalPrice: 500,
      status: "cancelled",
    });

    await eventService.deleteEvent(event.id);

    expect(await Event.countDocuments()).toBe(0);
  });
});

describe("eventService.addSeats", () => {
  let event;
  beforeEach(async () => {
    event = await eventService.createEvent(buildEvent({ seatsAvailable: 100 }));
  });

  it("[EVT-8] increases seatsAvailable by the given amount", async () => {
    const updated = await eventService.addSeats(event.id, 50);

    expect(updated.seatsAvailable).toBe(150);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(150);
  });

  it("[EVT-8] works when the event is sold out", async () => {
    const soldOut = await eventService.createEvent(buildEvent({ code: "FULL", seatsAvailable: 0 }));
    const updated = await eventService.addSeats(soldOut.id, 10);
    expect(updated.seatsAvailable).toBe(10);
  });

  it.each([[0], [-5], [2.5], ["10"], [null], [undefined], [NaN]])(
    "[EVT-8] rejects seats = %p with 400 and leaves the count unchanged",
    async (seats) => {
      await expect(eventService.addSeats(event.id, seats)).rejects.toMatchObject({
        statusCode: 400,
        code: "VALIDATION_ERROR",
        details: expect.arrayContaining([expect.objectContaining({ field: "seats" })]),
      });
      expect((await Event.findById(event.id)).seatsAvailable).toBe(100);
    }
  );

  it("[EVT-8] returns 404 EVENT_NOT_FOUND for an unknown id", async () => {
    const unknownId = new mongoose.Types.ObjectId().toString();
    await expect(eventService.addSeats(unknownId, 10)).rejects.toMatchObject({
      statusCode: 404,
      code: "EVENT_NOT_FOUND",
    });
  });

  it("[EVT-8] returns 400 INVALID_ID for a malformed id", async () => {
    await expect(eventService.addSeats("abc", 10)).rejects.toMatchObject({
      statusCode: 400,
      code: "INVALID_ID",
    });
  });

  // Guard: shows why we use $inc instead of read-modify-save
  it("[EVT-8] keeps every addition when admins add seats at the same time", async () => {
    await Promise.all(Array.from({ length: 5 }, () => eventService.addSeats(event.id, 10)));
    expect((await Event.findById(event.id)).seatsAvailable).toBe(150);
  });
});