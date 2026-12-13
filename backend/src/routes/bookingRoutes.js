const express = require("express");
const bookingController = require("../controllers/bookingController");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.use(authenticate);

router.get("/me", bookingController.getMyBookings);

module.exports = router;