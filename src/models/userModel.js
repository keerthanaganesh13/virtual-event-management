const { randomUUID } = require('crypto');

function createUser({ name, email, password, role }) {
  return {
    id: randomUUID(),
    name,
    email,
    password,
    role,
  };
}

function toPublicUser(user) {
  const { password, ...publicUser } = user;
  return publicUser;
}

module.exports = { createUser, toPublicUser };
