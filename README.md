# Virtual Event Management System

Node.js backend for virtual event management platform. This REST API lets organizers publish virtual events and attendees register for them.

## Features

- Attendee and invitation-protected organizer registration, with bcrypt password hashing.
- JWT authentication and role-based access control.
- Organizer event creation, editing, and deletion with event ownership checks.
- Attendee event registration, cancellation, and a personal event list.
- Nodemailer registration confirmation emails.
- In-memory storage; no external database is used.

## Technology stack

Node.js, Express, bcrypt, JSON Web Tokens, Nodemailer, dotenv, UUID IDs (`crypto.randomUUID`), Jest, and Supertest.

## Project structure

```text
src/
  config/
    emailConfig.js
  controllers/
    authController.js
    eventController.js
    participantController.js
  data/store.js
  middleware/
    authMiddleware.js
    errorMiddleware.js
    roleMiddleware.js
  models/
    eventModel.js
    userModel.js
  routes/
    authRoutes.js
    eventRoutes.js
  services/
    authService.js
    emailService.js
    eventService.js
  app.js
  server.js
tests/
  auth.test.js
  event.test.js
  participant.test.js
.env.example
```

## Installation

Requires a supported Node.js version and npm.

```bash
npm install
```

Copy `.env.example` to `.env` and set `JWT_SECRET` and a private `ORGANIZER_INVITATION_CODE`. Configure SMTP variables to send registration emails.

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port (defaults to `3000`) |
| `JWT_SECRET` | Secret used to sign and verify login tokens |
| `JWT_EXPIRES_IN` | Token lifetime (defaults to `1d`) |
| `ORGANIZER_INVITATION_CODE` | Required when registering an organizer |
| `SMTP_HOST`, `SMTP_PORT` | SMTP server address and port |
| `SMTP_SECURE` | Set to `true` for implicit TLS |
| `SMTP_USER`, `SMTP_PASS` | SMTP credentials |
| `SMTP_FROM` | Optional sender address (defaults to `SMTP_USER`) |

Never commit `.env` or share its secrets.

## Run the application

```bash
npm start
```

For development with automatic restarts:

```bash
npm run dev
```

The API listens on `http://localhost:3000` unless `PORT` is set.

## Authentication

Register and log in using the endpoints below. Include the login token on protected routes as `Authorization: Bearer <token>`. Public registrations are attendees. To register an organizer, send `"role": "organizer"` and the configured `"invitationCode"`.

## API

### Register

`POST /register`

```json
{
  "name": "Alex Attendee",
  "email": "alex@example.com",
  "password": "a-strong-password"
}
```

For an organizer, include `"role": "organizer"` and `"invitationCode": "<ORGANIZER_INVITATION_CODE>"`. Passwords must contain at least 8 characters. Returns the new user without its password hash.

### Login

`POST /login`

```json
{
  "email": "alex@example.com",
  "password": "a-strong-password"
}
```

Returns a JWT and public user details.

### List and view events

- `GET /events` — list events (public).
- `GET /events/:id` — get event details (public).

### Create, update, and delete events

- `POST /events` — create an event (organizer only).
- `PUT /events/:id` — update an event (owning organizer only; send any fields to update).
- `DELETE /events/:id` — delete an event (owning organizer only).

Event request example:

```json
{
  "title": "Virtual Node.js Meetup",
  "description": "An online meetup for Node.js developers.",
  "date": "2099-06-15",
  "time": "10:30"
}
```

Dates use `YYYY-MM-DD`; times use 24-hour `HH:mm`. Both must describe a future event.

### Participant registration

- `POST /events/:id/register` — register for an event (attendee only); sends a confirmation email.
- `DELETE /events/:id/register` — cancel registration (attendee only).
- `GET /my-events` — list events for the logged-in attendee.

All participant endpoints require a bearer token. Duplicate and past-event registrations are rejected.

## Tests

```bash
npm test
```

Tests use an email-service mock and do not require SMTP credentials.

## Storage note

Users and events are stored in memory. All data resets when the server restarts.
