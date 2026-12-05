jest.mock('../src/services/emailService', () => ({
  sendRegistrationConfirmation: jest.fn().mockResolvedValue(undefined),
}));

const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');
const { sendRegistrationConfirmation } = require('../src/services/emailService');

async function createUser(name, email, role) {
  await request(app).post('/register').send({
    name,
    email,
    password: 'secure-password',
    role,
    ...(role === 'organizer' ? { invitationCode: process.env.ORGANIZER_INVITATION_CODE } : {}),
  });
  const login = await request(app).post('/login').send({ email, password: 'secure-password' });
  return { token: login.body.token, user: login.body.user };
}

describe('participant API', () => {
  beforeEach(() => {
    store.users.length = 0;
    store.events.length = 0;
    sendRegistrationConfirmation.mockClear();
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.ORGANIZER_INVITATION_CODE = 'test-organizer-code';
  });

  test('registers for an event, prevents duplicates, lists and cancels registration', async () => {
    const attendee = await createUser('Event Attendee', 'attendee@example.com', 'attendee');
    const organizer = await createUser('Event Organizer', 'organizer@example.com', 'organizer');
    const created = await request(app)
      .post('/events')
      .set('Authorization', `Bearer ${organizer.token}`)
      .send({
        title: 'Virtual Meetup',
        description: 'A meetup hosted online.',
        date: '2099-06-15',
        time: '10:30',
      });
    const eventId = created.body.event.id;

    const registration = await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendee.token}`);
    const duplicate = await request(app)
      .post(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendee.token}`);
    const myEvents = await request(app)
      .get('/my-events')
      .set('Authorization', `Bearer ${attendee.token}`);
    const cancellation = await request(app)
      .delete(`/events/${eventId}/register`)
      .set('Authorization', `Bearer ${attendee.token}`);

    expect(registration.status).toBe(200);
    expect(sendRegistrationConfirmation).toHaveBeenCalledTimes(1);
    expect(duplicate.status).toBe(409);
    expect(myEvents.body.events).toHaveLength(1);
    expect(cancellation.status).toBe(200);
    expect(store.events[0].participants).not.toContain(attendee.user.id);
  });

  test('rejects registration for a missing event', async () => {
    const attendee = await createUser('Event Attendee', 'attendee@example.com', 'attendee');
    const response = await request(app)
      .post('/events/missing-event/register')
      .set('Authorization', `Bearer ${attendee.token}`);

    expect(response.status).toBe(404);
  });
});
