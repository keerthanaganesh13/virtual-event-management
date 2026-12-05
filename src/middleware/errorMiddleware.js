function notFoundHandler(req, res, next) {
  const error = new Error(`Route ${req.method} ${req.originalUrl} not found.`);
  error.status = 404;
  next(error);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status >= 500) console.error(error);
  return res.status(status).json({
    message: status >= 500 && status === 500 ? 'Internal server error.' : error.message,
  });
}

module.exports = { notFoundHandler, errorHandler };
