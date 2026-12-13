const express = require("express");
const eventController = require("../controllers/eventController");
const authenticate = require("../middleware/authenticate");
const requireRole = require("../middleware/requireRole");
const bookingController = require("../controllers/bookingController");

const router = express.Router();

router.use(authenticate);

router.get("/search", eventController.searchEvents); // keep above any "/:id" route
router.get("/", eventController.listEvents);
router.post("/", requireRole("admin"), eventController.createEvent);
router.put("/:id", requireRole("admin"), eventController.updateEvent);
router.delete("/:id", requireRole("admin"), eventController.deleteEvent);
router.post("/:id/add-seats", requireRole("admin"), eventController.addSeats);
router.post("/:id/book", bookingController.bookEvent);

module.exports = router;