const request = require("supertest");
const db = require("../helpers/db");
const app = require("../../src/app");
const Event = require("../../src/models/Event");
const User = require("../../src/models/User");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const { createUserWithToken } = require("../helpers/auth");
const { seedSearchEvents } = require("../helpers/seed");
const Booking = require("../../src/models/Booking");

let admin;
let user;

beforeAll(async () => {
  await db.connect();
  await db.clear();
  await Event.init();
  await User.init();
});
beforeEach(async () => {
  admin = await createUserWithToken("admin");
  user = await createUserWithToken("user");
});
afterEach(db.clear);
afterAll(db.disconnect);

describe("POST /api/events", () => {
  it("[EVT-1] returns 201 with the saved event for an admin", async () => {
    const input = buildEvent();

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authHeader)
      .send(input);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      code: "ROCK-01",
      name: "Rock Night",
      category: "concert",
      price: 500,
      seatsAvailable: 100,
      date: input.date.toISOString(),
    });
    expect(res.body.id).toEqual(expect.any(String));
    expect(await Event.countDocuments()).toBe(1);
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).post("/api/events").send(buildEvent());
    expect(res.status).toBe(401);
    expect(await Event.countDocuments()).toBe(0);
  });

  it("[AUTH-7] returns 403 for a normal user", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", user.authHeader)
      .send(buildEvent());
    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(0);
  });

  it("[EVT-3] returns 400 in the standard format for invalid data", async () => {
    const res = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authHeader)
      .send(buildEvent({ price: -5, category: "party" }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "price" }),
        expect.objectContaining({ field: "category" }),
      ])
    );
  });

  it("[EVT-2] returns 409 DUPLICATE_EVENT_CODE for an existing code", async () => {
    await Event.create(buildEvent());

    const res = await request(app)
      .post("/api/events")
      .set("Authorization", admin.authHeader)
      .send(buildEvent({ name: "Another show" }));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });
});

describe("GET /api/events", () => {
  it("[EVT-4] returns upcoming events for a logged-in user", async () => {
    await Event.create([
      buildEvent({ code: "PAST", date: daysFromNow(-1) }),
      buildEvent({ code: "LATER", date: daysFromNow(5) }),
      buildEvent({ code: "SOON", date: daysFromNow(1) }),
    ]);

    const res = await request(app).get("/api/events").set("Authorization", user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.map((e) => e.code)).toEqual(["SOON", "LATER"]);
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).get("/api/events");
    expect(res.status).toBe(401);
  });
});

describe("GET /api/events/search", () => {
  beforeEach(seedSearchEvents);

  it("[EVT-5] returns events matching all filters", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({ category: "concert", maxPrice: 400 })
      .set("Authorization", user.authHeader);

    expect(res.status).toBe(200);
    expect(res.body.map((e) => e.code)).toEqual(["JAZZ"]);
  });

  it("[EVT-5] returns 400 in the standard format for a bad filter", async () => {
    const res = await request(app)
      .get("/api/events/search")
      .query({ minPrice: "abc" })
      .set("Authorization", user.authHeader);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details).toEqual([expect.objectContaining({ field: "minPrice" })]);
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).get("/api/events/search");
    expect(res.status).toBe(401);
  });
});

describe("PUT /api/events/:id", () => {
  let event;
  beforeEach(async () => {
    event = await Event.create(buildEvent());
  });

  it("[EVT-6] returns 200 with the updated event for an admin", async () => {
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader)
      .send({ name: "Renamed", price: 700 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, name: "Renamed", price: 700, code: "ROCK-01" });
  });

  it("[EVT-6] does not change seatsAvailable", async () => {
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader)
      .send({ seatsAvailable: 999 });

    expect(res.status).toBe(200);
    expect(res.body.seatsAvailable).toBe(100);
  });

  it("[AUTH-7] returns 403 for a normal user", async () => {
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", user.authHeader)
      .send({ name: "Hacked" });
    expect(res.status).toBe(403);
    expect((await Event.findById(event.id)).name).toBe("Rock Night");
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).put(`/api/events/${event.id}`).send({ name: "X" });
    expect(res.status).toBe(401);
  });

  it("[EVT-3] returns 400 for invalid data", async () => {
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader)
      .send({ price: -1 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("[EVT-6] returns 404 for an unknown id and 400 for a malformed id", async () => {
    const unknown = await request(app)
      .put("/api/events/64b64c4f9d1e8a0012345678")
      .set("Authorization", admin.authHeader)
      .send({ name: "X" });
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.code).toBe("EVENT_NOT_FOUND");

    const malformed = await request(app)
      .put("/api/events/abc")
      .set("Authorization", admin.authHeader)
      .send({ name: "X" });
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe("INVALID_ID");
  });

  it("[EVT-2] returns 409 when the code belongs to another event", async () => {
    await Event.create(buildEvent({ code: "ROCK-02" }));
    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader)
      .send({ code: "rock-02" });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("DUPLICATE_EVENT_CODE");
  });
});

describe("DELETE /api/events/:id", () => {
  let event;
  beforeEach(async () => {
    event = await Event.create(buildEvent());
  });

  it("[EVT-7] returns 204 and removes the event for an admin", async () => {
    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader);

    expect(res.status).toBe(204);
    expect(res.text).toBe("");
    expect(await Event.countDocuments()).toBe(0);
  });

  it("[AUTH-7] returns 403 for a normal user and keeps the event", async () => {
    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", user.authHeader);
    expect(res.status).toBe(403);
    expect(await Event.countDocuments()).toBe(1);
  });

  it("[EVT-7] returns 404 for an unknown id", async () => {
    const res = await request(app)
      .delete("/api/events/64b64c4f9d1e8a0012345678")
      .set("Authorization", admin.authHeader);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });

    it("[EVT-7] returns 409 EVENT_HAS_BOOKINGS when the event has confirmed bookings", async () => {
    await Booking.create({ user: user.user.id, event: event.id, tickets: 1, totalPrice: 500 });

    const res = await request(app)
      .delete(`/api/events/${event.id}`)
      .set("Authorization", admin.authHeader);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EVENT_HAS_BOOKINGS");
    expect(await Event.countDocuments()).toBe(1);
  });
});

describe("POST /api/events/:id/add-seats", () => {
  let event;
  beforeEach(async () => {
    event = await Event.create(buildEvent({ seatsAvailable: 100 }));
  });

  it("[EVT-8] returns 200 with the increased seat count for an admin", async () => {
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", admin.authHeader)
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: event.id, seatsAvailable: 150 });
  });

  it("[EVT-8] returns 400 for invalid seats, and for a missing body", async () => {
    const invalid = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", admin.authHeader)
      .send({ seats: 0 });
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const noBody = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", admin.authHeader);
    expect(noBody.status).toBe(400);
  });

  it("[AUTH-7] returns 403 for a normal user", async () => {
    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set("Authorization", user.authHeader)
      .send({ seats: 50 });
    expect(res.status).toBe(403);
  });

  it("[AUTH-6] returns 401 without a token", async () => {
    const res = await request(app).post(`/api/events/${event.id}/add-seats`).send({ seats: 50 });
    expect(res.status).toBe(401);
  });

  it("[EVT-8] returns 404 for an unknown event", async () => {
    const res = await request(app)
      .post("/api/events/64b64c4f9d1e8a0012345678/add-seats")
      .set("Authorization", admin.authHeader)
      .send({ seats: 5 });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("EVENT_NOT_FOUND");
  });
});