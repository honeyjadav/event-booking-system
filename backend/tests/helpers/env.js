require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
require("dotenv").config({ quiet: true });
process.env.JWT_SECRET = "test-secret";
process.env.JWT_EXPIRES_IN = "1d";