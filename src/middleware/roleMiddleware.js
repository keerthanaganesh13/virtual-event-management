function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: `Only ${role}s can access this resource.` });
    }
    return next();
  };
}

module.exports = { requireRole };
