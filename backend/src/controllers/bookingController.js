const bookingService = require("../services/bookingService");

// The user id comes from the verified token, never from the request body
exports.bookEvent = async (req, res) => {
  const booking = await bookingService.bookEvent(req.user.id, req.params.id, req.body?.tickets);
  res.status(201).json(booking);
};

exports.getMyBookings = async (req, res) => {
  res.status(200).json(await bookingService.getMyBookings(req.user.id));
};

exports.cancelBooking = async (req, res) => {
  res.status(200).json(await bookingService.cancelBooking(req.user.id, req.params.id));
};