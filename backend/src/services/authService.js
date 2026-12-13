const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

const toPublic = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

function validateRegistration({ name, email, password } = {}) {
  const details = [];
  if (typeof name !== "string" || !name.trim()) {
    details.push({ field: "name", message: "Name is required" });
  }
  if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
    details.push({ field: "email", message: "A valid email is required" });
  }
  if (typeof password !== "string" || password.length < 8) {
    details.push({ field: "password", message: "Password must be at least 8 characters" });
  }
  if (details.length > 0) {
    throw new AppError(400, "VALIDATION_ERROR", "Invalid registration data", details);
  }
}

async function register(input) {
  validateRegistration(input);
  const { name, email, password } = input;
  const hash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hash });
  return { user: toPublic(user), token: signToken(user) };
}

module.exports = { register, signToken, toPublic };