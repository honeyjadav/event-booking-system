const eventService = require("../services/eventService");

exports.createEvent = async (req, res) => {
  const event = await eventService.createEvent(req.body);
  res.status(201).json(event);
};

exports.listEvents = async (req, res) => {
  res.status(200).json(await eventService.listUpcoming());
};

exports.searchEvents = async (req, res) => {
  res.status(200).json(await eventService.searchEvents(req.query));
};

exports.updateEvent = async (req, res) => {
  res.status(200).json(await eventService.updateEvent(req.params.id, req.body));
};

exports.deleteEvent = async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.status(204).send();
};

exports.addSeats = async (req, res) => {
  res.status(200).json(await eventService.addSeats(req.params.id, req.body?.seats));
};