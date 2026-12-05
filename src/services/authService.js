const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const store = require('../data/store');
const { createUser, toPublicUser } = require('../models/userModel');

function createError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function validateRegistration({ name, email, password }) {
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    throw createError(400, 'Name, email, and password are required.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw createError(400, 'A valid email address is required.');
  }

  if (password.length < 8) {
    throw createError(400, 'Password must be at least 8 characters long.');
  }
}

async function register({ name, email, password, role, invitationCode }) {
  validateRegistration({ name, email, password });

  const normalizedEmail = email.trim().toLowerCase();
  if (store.users.some((user) => user.email === normalizedEmail)) {
    throw createError(409, 'An account with this email already exists.');
  }

  const requestedRole = role === undefined ? 'attendee' : role;
  if (!['attendee', 'organizer'].includes(requestedRole)) {
    throw createError(400, 'Role must be attendee or organizer.');
  }

  if (requestedRole === 'organizer') {
    const expectedCode = process.env.ORGANIZER_INVITATION_CODE;
    if (!expectedCode || invitationCode !== expectedCode) {
      throw createError(403, 'A valid organizer invitation code is required.');
    }
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = createUser({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: requestedRole,
  });
  store.users.push(user);
  return toPublicUser(user);
}

async function login({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw createError(400, 'Email and password are required.');
  }

  const user = store.users.find((item) => item.email === email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw createError(401, 'Invalid email or password.');
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw createError(500, 'JWT_SECRET is not configured.');
  }

  const token = jwt.sign(
    { sub: user.id },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' },
  );
  return { token, user: toPublicUser(user) };
}

module.exports = { register, login, createError };
