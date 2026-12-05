const request = require('supertest');
const app = require('../src/app');
const store = require('../src/data/store');

describe('authentication API', () => {
  beforeEach(() => {
    store.users.length = 0;
    store.events.length = 0;
    process.env.JWT_SECRET = 'test-jwt-secret';
    process.env.ORGANIZER_INVITATION_CODE = 'test-organizer-code';
  });

  test('registers an attendee without returning a password hash', async () => {
    const response = await request(app).post('/register').send({
      name: 'Taylor Attendee',
      email: 'taylor@example.com',
      password: 'secure-password',
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('attendee');
    expect(response.body.user.password).toBeUndefined();
    expect(store.users[0].password).not.toBe('secure-password');
  });

  test('rejects duplicate email registration', async () => {
    const user = {
      name: 'Taylor Attendee',
      email: 'taylor@example.com',
      password: 'secure-password',
    };
    await request(app).post('/register').send(user);
    const response = await request(app).post('/register').send(user);

    expect(response.status).toBe(409);
  });

  test('returns a validation error when registration fields are missing', async () => {
    const response = await request(app).post('/register').send({});
    expect(response.status).toBe(400);
  });

  test('allows organizer registration only with the invitation code', async () => {
    const response = await request(app).post('/register').send({
      name: 'Morgan Organizer',
      email: 'morgan@example.com',
      password: 'secure-password',
      role: 'organizer',
      invitationCode: process.env.ORGANIZER_INVITATION_CODE,
    });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('organizer');
  });

  test('logs in and rejects an invalid password', async () => {
    const credentials = {
      name: 'Taylor Attendee',
      email: 'taylor@example.com',
      password: 'secure-password',
    };
    await request(app).post('/register').send(credentials);

    const login = await request(app).post('/login').send({
      email: credentials.email,
      password: credentials.password,
    });
    const invalid = await request(app).post('/login').send({
      email: credentials.email,
      password: 'incorrect-password',
    });

    expect(login.status).toBe(200);
    expect(login.body.token).toEqual(expect.any(String));
    expect(login.body.user.password).toBeUndefined();
    expect(invalid.status).toBe(401);
  });

  test('rejects unauthenticated event creation', async () => {
    const response = await request(app).post('/events').send({});
    expect(response.status).toBe(401);
  });
});
