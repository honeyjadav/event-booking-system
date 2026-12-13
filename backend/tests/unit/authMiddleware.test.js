const jwt = require("jsonwebtoken");
const authenticate = require("../../src/middleware/authenticate");

const tokenFor = (payload = { id: "u1", role: "user" }, secret = process.env.JWT_SECRET, options = {}) =>
  jwt.sign(payload, secret, options);

// Runs the middleware with a fake request and returns what it did
const run = (headers = {}) => {
  const req = { headers };
  const next = jest.fn();
  authenticate(req, {}, next);
  return { req, next };
};

describe("authenticate", () => {
  it("[AUTH-6] returns 401 UNAUTHORIZED when there is no Authorization header", () => {
    const { next } = run();
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" })
    );
  });

  it.each([["Bearer"], ["Bearer "], ["Basic abc123"], ["abc"]])(
    "[AUTH-6] returns 401 UNAUTHORIZED for the header %p",
    (header) => {
      const { next } = run({ authorization: header });
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" })
      );
    }
  );

  it("[AUTH-6] returns 401 INVALID_TOKEN for a malformed token", () => {
    const { next } = run({ authorization: "Bearer not.a.jwt" });
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "INVALID_TOKEN" })
    );
  });

  it("[AUTH-6] returns 401 INVALID_TOKEN for a token signed with another secret", () => {
    const { next } = run({ authorization: `Bearer ${tokenFor(undefined, "other-secret")}` });
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "INVALID_TOKEN" })
    );
  });

  it("[AUTH-6] returns 401 INVALID_TOKEN for an expired token", () => {
    const expired = tokenFor({ id: "u1", role: "user" }, process.env.JWT_SECRET, { expiresIn: -10 });
    const { next } = run({ authorization: `Bearer ${expired}` });
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 401, code: "INVALID_TOKEN" })
    );
  });

  it("[AUTH-6] sets req.user and continues for a valid token", () => {
    const { req, next } = run({ authorization: `Bearer ${tokenFor({ id: "u1", role: "admin" })}` });
    expect(req.user).toEqual({ id: "u1", role: "admin" });
    expect(next).toHaveBeenCalledWith(); // called with no error
  });
});