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