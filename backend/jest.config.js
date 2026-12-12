module.exports = {
  testEnvironment: "node",
  testTimeout: 30000,
  setupFiles: ["<rootDir>/tests/helpers/env.js"],
  collectCoverageFrom: ["src/**/*.js", "!src/server.js", "!src/scripts/**"],
};