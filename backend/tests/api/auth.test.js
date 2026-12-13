const request = require("supertest");
const db = require("../helpers/db");
const app = require("../../src/app");
const User = require("../../src/models/User");

beforeAll(async () => {
  await db.connect();
  await User.init(); 
});
afterEach(db.clear);
afterAll(db.disconnect);

const validUser = { name: "Asha", email: "asha@test.com", password: "secret123" };

describe("POST /api/auth/register", () => {
  it("[AUTH-1] returns 201 with a token and the public user", async () => {
    const res = await request(app).post("/api/auth/register").send(validUser);

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: "Asha", email: "asha@test.com", role: "user" });
    expect(res.body.user.password).toBeUndefined();
  });

  it("[AUTH-1] ignores a role sent in the body", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("user");
  });
});

describe("POST /api/auth/register errors", () => {
  it("[AUTH-2] returns 400 in the standard error format", async () => {
    const res = await request(app).post("/api/auth/register").send({ email: "bad" });

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: expect.any(String),
        details: expect.arrayContaining([
          expect.objectContaining({ field: "name" }),
          expect.objectContaining({ field: "email" }),
          expect.objectContaining({ field: "password" }),
        ]),
      },
    });
  });

  it("[AUTH-2] returns 400 when no body is sent at all", async () => {
    const res = await request(app).post("/api/auth/register");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("[AUTH-2] returns 400 for malformed JSON", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .set("Content-Type", "application/json")
      .send("{ not valid json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("[AUTH-3] returns 409 EMAIL_TAKEN for a duplicate email", async () => {
    await request(app).post("/api/auth/register").send(validUser);
    const res = await request(app)
      .post("/api/auth/register")
      .send({ ...validUser, email: "ASHA@test.com" });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_TAKEN");
    expect(res.body.error.details).toEqual([]);
  });
});

describe("POST /api/auth/login", () => {
  beforeEach(async () => {
    await request(app).post("/api/auth/register").send(validUser);
  });

  it("[AUTH-4] returns 200 with a token and the public user", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "asha@test.com", password: "secret123" });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: "asha@test.com", role: "user" });
    expect(res.body.user.password).toBeUndefined();
  });

  it("[AUTH-5] returns 401 INVALID_CREDENTIALS for a wrong password", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "asha@test.com", password: "wrong-password" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("[AUTH-5] returns 401 INVALID_CREDENTIALS for an unknown email", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@test.com", password: "secret123" });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("[AUTH-5] returns 400 when the email or password is missing", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "asha@test.com" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});