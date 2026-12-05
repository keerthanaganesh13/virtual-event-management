const { randomUUID } = require('crypto');

function createEvent({ title, description, date, time, organizerId }) {
  return {
    id: randomUUID(),
    title,
    description,
    date,
    time,
    organizerId,
    participants: [],
  };
}

module.exports = { createEvent };
