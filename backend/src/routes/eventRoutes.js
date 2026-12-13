const express = require("express");
const eventController = require("../controllers/eventController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");

const router = express.Router();

router.use(authenticate); // every events route needs a valid token

router.post("/", requireRole("admin"), eventController.createEvent);
router.get("/search", eventController.searchEvents);
router.get("/", eventController.listEvents);

module.exports = router;