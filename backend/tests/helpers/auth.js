const User = require("../../src/models/User");
const { signToken } = require("../../src/utils/token");

/** Creates a user with the given role directly in the DB and returns a ready-to-use header. */
exports.createUserWithToken = async (role = "user") => {
  const user = await User.create({
    name: role,
    email: `${role}@test.com`,
    password: "not-used-in-these-tests",
    role,
  });
  return { user, authHeader: `Bearer ${signToken(user)}` };
};

/** Creates a plain user with a unique email, with no token. */
exports.createUser = (email = "buyer@test.com", role = "user") =>
  User.create({ name: email.split("@")[0], email, password: "not-used-in-these-tests", role });