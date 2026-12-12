const db = require("../helpers/db");
const User = require("../../src/models/User");
const authService = require("../../src/services/authService");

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