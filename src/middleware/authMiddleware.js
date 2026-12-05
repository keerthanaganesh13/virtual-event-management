const jwt = require('jsonwebtoken');
const store = require('../data/store');

function authenticateToken(req, res, next) {
  const authorization = req.headers.authorization;
  const [scheme, token] = authorization ? authorization.split(' ') : [];
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'Authentication token is required.' });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const error = new Error('JWT_SECRET is not configured.');
    error.status = 500;
    return next(error);
  }

  try {
    const payload = jwt.verify(token, secret);
    const user = store.users.find((item) => item.id === payload.sub);
    if (!user) return res.status(401).json({ message: 'Invalid authentication token.' });
    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}

module.exports = { authenticateToken };
