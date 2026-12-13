const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const authenticate = require("../../src/middleware/authenticate");
const requireRole = require("../../src/middleware/requireRole");
const errorHandler = require("../../src/middleware/errorHandler");

// A tiny app that uses the real middleware. No database needed.
const app = express();
app.get("/protected", authenticate, (req, res) => res.json({ user: req.user }));
app.get("/admin-only", authenticate, requireRole("admin"), (req, res) => res.json({ ok: true }));
app.use(errorHandler);

const bearer = (role) =>
  `Bearer ${jwt.sign({ id: "u1", role }, process.env.JWT_SECRET, { expiresIn: "1h" })}`;

describe("auth middleware over HTTP", () => {
  it("[AUTH-6] returns 401 UNAUTHORIZED in the standard format when no token is sent", async () => {
    const res = await request(app).get("/protected");
    expect(res.status).toBe(401);
    expect(res.body.error).toMatchObject({ code: "UNAUTHORIZED", details: [] });
  });

  it("[AUTH-6] returns 401 INVALID_TOKEN for a bad token", async () => {
    const res = await request(app).get("/protected").set("Authorization", "Bearer garbage");
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_TOKEN");
  });

  it("[AUTH-6] lets a valid token through", async () => {
    const res = await request(app).get("/protected").set("Authorization", bearer("user"));
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({ id: "u1", role: "user" });
  });

  it("[AUTH-7] returns 403 FORBIDDEN for a user on an admin-only route", async () => {
    const res = await request(app).get("/admin-only").set("Authorization", bearer("user"));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("[AUTH-7] lets an admin through", async () => {
    const res = await request(app).get("/admin-only").set("Authorization", bearer("admin"));
    expect(res.status).toBe(200);
  });
});