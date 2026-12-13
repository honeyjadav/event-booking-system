const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const { validateRegistration } = require("../validators/authValidator");

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });

const toPublic = (u) => ({ id: u.id, name: u.name, email: u.email, role: u.role });

async function register(input) {
  validateRegistration(input);
  const { name, email, password } = input;
  const hash = await bcrypt.hash(password, 10);

  let user;
  try {
    user = await User.create({ name, email, password: hash });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, "EMAIL_TAKEN", "Email is already registered");
    }
    throw err;
  }

  return { user: toPublic(user), token: signToken(user) };
}

async function login({ email }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  return { user: toPublic(user), token: signToken(user) };
}

module.exports = { register, login, signToken, toPublic };