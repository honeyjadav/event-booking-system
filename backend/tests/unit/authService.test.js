const db = require("../helpers/db");
const User = require("../../src/models/User");
const authService = require("../../src/services/authService");
const jwt = require("jsonwebtoken");

beforeAll(async () => { await db.connect(); await User.init(); });
afterEach(db.clear);
afterAll(db.disconnect);

describe("authService.register", () => {
  it("[AUTH-1] saves a hashed password, role 'user', and returns a token", async () => {
    const { user, token } = await authService.register({
      name: "Asha", email: "asha@test.com", password: "secret123",
    });

    expect(user.role).toBe("user");
    expect(token).toEqual(expect.any(String));
    const saved = await User.findById(user.id).select("+password");
    expect(saved.password).not.toBe("secret123");
  });
});

describe("authService.register validation", () => {
  const valid = { name: "Asha", email: "asha@test.com", password: "secret123" };

  it.each([
    ["name", { ...valid, name: "" }],
    ["name", { ...valid, name: undefined }],
    ["email", { ...valid, email: "not-an-email" }],
    ["email", { ...valid, email: undefined }],
    ["password", { ...valid, password: "short" }],
    ["password", { ...valid, password: undefined }],
  ])("[AUTH-2] rejects an invalid %s", async (field, input) => {
    await expect(authService.register(input)).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
  });

  it("[AUTH-2] reports every bad field and saves nothing", async () => {
    await expect(authService.register({})).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([
        expect.objectContaining({ field: "name" }),
        expect.objectContaining({ field: "email" }),
        expect.objectContaining({ field: "password" }),
      ]),
    });
    expect(await User.countDocuments()).toBe(0);
  });
});

describe("authService.register duplicate email", () => {
  it("[AUTH-3] rejects a duplicate email, ignoring letter case", async () => {
    await authService.register({ name: "Asha", email: "asha@test.com", password: "secret123" });

    await expect(
      authService.register({ name: "Other", email: "ASHA@test.com", password: "secret123" })
    ).rejects.toMatchObject({ statusCode: 409, code: "EMAIL_TAKEN" });

    expect(await User.countDocuments()).toBe(1);
  });
});

describe("authService.login", () => {
  beforeEach(async () => {
    await authService.register({ name: "Asha", email: "asha@test.com", password: "secret123" });
  });

  it("[AUTH-4] returns a token and the public user for valid credentials", async () => {
    const { user, token } = await authService.login({
      email: "asha@test.com",
      password: "secret123",
    });

    expect(user).toMatchObject({ email: "asha@test.com", role: "user" });
    expect(user.password).toBeUndefined();
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    expect(payload).toMatchObject({ id: user.id, role: "user" });
  });

  it("[AUTH-4] ignores letter case and spaces in the email", async () => {
    const { user } = await authService.login({
      email: "  ASHA@Test.com ",
      password: "secret123",
    });
    expect(user.email).toBe("asha@test.com");
  });
  
    it("[AUTH-5] rejects a wrong password with 401", async () => {
    await expect(
      authService.login({ email: "asha@test.com", password: "wrong-password" })
    ).rejects.toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });
  });

  it("[AUTH-5] rejects an unknown email with the same 401 and message", async () => {
    const wrongPassword = await authService
      .login({ email: "asha@test.com", password: "wrong-password" })
      .catch((e) => e);
    const unknownEmail = await authService
      .login({ email: "nobody@test.com", password: "secret123" })
      .catch((e) => e);

    expect(unknownEmail).toMatchObject({ statusCode: 401, code: "INVALID_CREDENTIALS" });
    // Same message in both cases, so the API never reveals which emails exist
    expect(unknownEmail.message).toBe(wrongPassword.message);
  });

  it.each([
    ["email", { password: "secret123" }],
    ["password", { email: "asha@test.com" }],
  ])("[AUTH-5] rejects a missing %s with 400", async (field, input) => {
    await expect(authService.login(input)).rejects.toMatchObject({
      statusCode: 400,
      code: "VALIDATION_ERROR",
      details: expect.arrayContaining([expect.objectContaining({ field })]),
    });
  });
});