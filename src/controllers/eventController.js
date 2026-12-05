const eventService = require('../services/eventService');

function listEvents(req, res) {
  return res.status(200).json({ events: eventService.listEvents() });
}

function getEvent(req, res) {
  return res.status(200).json({ event: eventService.findEvent(req.params.id) });
}

function createEvent(req, res) {
  const event = eventService.create(req.body || {}, req.user.id);
  return res.status(201).json({ event });
}

function updateEvent(req, res) {
  const event = eventService.update(req.params.id, req.body || {}, req.user.id);
  return res.status(200).json({ event });
}

function deleteEvent(req, res) {
  eventService.remove(req.params.id, req.user.id);
  return res.status(204).send();
}

module.exports = { listEvents, getEvent, createEvent, updateEvent, deleteEvent };
