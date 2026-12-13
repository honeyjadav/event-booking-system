const db = require("../helpers/db");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const Event = require("../../src/models/Event");
const eventService = require("../../src/services/eventService");

beforeAll(async () => {
  await db.connect();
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