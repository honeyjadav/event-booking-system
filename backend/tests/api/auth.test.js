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