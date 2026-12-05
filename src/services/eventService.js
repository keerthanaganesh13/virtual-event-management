const store = require('../data/store');
const { createEvent } = require('../models/eventModel');
const { sendRegistrationConfirmation } = require('./emailService');
const { createError } = require('./authService');

function getEvent(id) {
  const event = store.events.find((item) => item.id === id);
  if (!event) throw createError(404, 'Event not found.');
  return event;
}

function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function validateEventFields({ title, description, date, time }) {
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof description !== 'string' ||
    !description.trim() ||
    typeof date !== 'string' ||
    typeof time !== 'string'
  ) {
    throw createError(400, 'Title, description, date, and time are required.');
  }

  if (!isValidDate(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw createError(400, 'Date must be a valid YYYY-MM-DD date and time must use HH:mm.');
  }

  const eventTime = new Date(`${date}T${time}:00`);
  if (Number.isNaN(eventTime.getTime()) || eventTime <= new Date()) {
    throw createError(400, 'Event date and time must be in the future.');
  }
}

function listEvents() {
  return store.events;
}

function findEvent(id) {
  return getEvent(id);
}

function create({ title, description, date, time }, organizerId) {
  validateEventFields({ title, description, date, time });
  const event = createEvent({
    title: title.trim(),
    description: description.trim(),
    date,
    time,
    organizerId,
  });
  store.events.push(event);
  return event;
}

function update(id, updates, organizerId) {
  const event = getEvent(id);
  if (event.organizerId !== organizerId) {
    throw createError(403, 'Only the event organizer can update this event.');
  }

  const nextFields = {
    title: updates.title === undefined ? event.title : updates.title,
    description: updates.description === undefined ? event.description : updates.description,
    date: updates.date === undefined ? event.date : updates.date,
    time: updates.time === undefined ? event.time : updates.time,
  };
  validateEventFields(nextFields);
  Object.assign(event, {
    ...nextFields,
    title: nextFields.title.trim(),
    description: nextFields.description.trim(),
  });
  return event;
}

function remove(id, organizerId) {
  const event = getEvent(id);
  if (event.organizerId !== organizerId) {
    throw createError(403, 'Only the event organizer can delete this event.');
  }
  store.events.splice(store.events.indexOf(event), 1);
}

async function registerParticipant(id, attendee) {
  const event = getEvent(id);
  const eventTime = new Date(`${event.date}T${event.time}:00`);
  if (eventTime <= new Date()) {
    throw createError(400, 'Cannot register for a past event.');
  }
  if (event.participants.includes(attendee.id)) {
    throw createError(409, 'You are already registered for this event.');
  }

  event.participants.push(attendee.id);
  try {
    await sendRegistrationConfirmation(attendee, event);
  } catch (error) {
    event.participants.splice(event.participants.indexOf(attendee.id), 1);
    throw error;
  }
  return event;
}

function cancelRegistration(id, attendeeId) {
  const event = getEvent(id);
  const participantIndex = event.participants.indexOf(attendeeId);
  if (participantIndex === -1) {
    throw createError(404, 'You are not registered for this event.');
  }
  event.participants.splice(participantIndex, 1);
  return event;
}

function getMyEvents(attendeeId) {
  return store.events.filter((event) => event.participants.includes(attendeeId));
}

module.exports = {
  listEvents,
  findEvent,
  create,
  update,
  remove,
  registerParticipant,
  cancelRegistration,
  getMyEvents,
};
