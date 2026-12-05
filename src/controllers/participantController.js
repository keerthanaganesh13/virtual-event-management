const eventService = require('../services/eventService');

async function register(req, res) {
  const event = await eventService.registerParticipant(req.params.id, req.user);
  return res.status(200).json({ message: 'Event registration confirmed.', event });
}

function cancel(req, res) {
  const event = eventService.cancelRegistration(req.params.id, req.user.id);
  return res.status(200).json({ message: 'Event registration cancelled.', event });
}

function myEvents(req, res) {
  return res.status(200).json({ events: eventService.getMyEvents(req.user.id) });
}

module.exports = { register, cancel, myEvents };
