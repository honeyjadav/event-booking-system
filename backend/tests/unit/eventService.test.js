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