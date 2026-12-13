const request = require("supertest");
const db = require("../helpers/db");
const app = require("../../src/app");
const Event = require("../../src/models/Event");
const User = require("../../src/models/User");
const { buildEvent, daysFromNow } = require("../helpers/factories");
const { createUserWithToken } = require("../helpers/auth");
const { seedSearchEvents } = require("../helpers/seed");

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