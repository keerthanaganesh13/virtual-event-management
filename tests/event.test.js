const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');

async function createOrganizer(email) {
  await request(app).post('/register').send({
    name: 'Event Organizer',
    email,
    password: 'secure-password',
    role: 'organizer',
    invitationCode: process.env.ORGANIZER_INVITATION_CODE,
  });
  const login = await request(app).post('/login').send({ email, password: 'secure-password' });
  return login.body.token;
}

describe('event API', () => {
  beforeEach(() => {
    store.users.length = 0;
    store.events.length = 0;
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.ORGANIZER_INVITATION_CODE = 'test-organizer-code';
  });

  test('allows an organizer to create, update, and delete an event', async () => {
    const token = await createOrganizer('organizer@example.com');
    const eventData = {
      title: 'Node.js Conference',
      description: 'A virtual conference for Node.js developers.',
      date: '2099-06-15',
      time: '10:30',
    };
    const created = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${token}`)
      .send(eventData);
    expect(created.status).toBe(201);

    const updated = await request(app)
      .put(`/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Node.js Conference' });
    expect(updated.status).toBe(200);
    expect(updated.body.event.title).toBe('Updated Node.js Conference');

    const deleted = await request(app)
      .delete(`/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(deleted.status).toBe(204);
    expect(store.events).toHaveLength(0);
  });

  test('does not allow attendees to create events', async () => {
    await request(app).post('/register').send({
      name: 'Attendee',
      email: 'attendee@example.com',
      password: 'secure-password',
    });
    const login = await request(app).post('/login').send({
      email: 'attendee@example.com',
      password: 'secure-password',
    });
    const response = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${login.body.token}`)
      .send({
        title: 'Not allowed',
        description: 'Attendees cannot create events.',
        date: '2099-06-15',
        time: '10:30',
      });

    expect(response.status).toBe(403);
  });

  test('prevents a different organizer from updating or deleting an event', async () => {
    const ownerToken = await createOrganizer('owner@example.com');
    const otherToken = await createOrganizer('other@example.com');
    const created = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Owned event',
        description: 'Owned by first organizer.',
        date: '2099-06-15',
        time: '10:30',
      });

    const updated = await request(app)
      .put(`/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Attempted update' });
    const deleted = await request(app)
      .delete(`/events/${created.body.event.id}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(updated.status).toBe(403);
    expect(deleted.status).toBe(403);
  });

  test('rejects invalid event IDs, dates, and past events', async () => {
    const token = await createOrganizer('organizer@example.com');
    const missing = await request(app).get('/events/not-a-real-id');
    const invalidDate = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Invalid date',
        description: 'Date does not exist.',
        date: '2099-02-30',
        time: '10:30',
      });
    const pastEvent = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Past event',
        description: 'This event has already happened.',
        date: '2000-01-01',
        time: '10:30',
      });

    expect(missing.status).toBe(404);
    expect(invalidDate.status).toBe(400);
    expect(pastEvent.status).toBe(400);
  });
});
