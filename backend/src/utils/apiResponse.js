class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

function sendSuccess(res, { statusCode = 200, message = 'OK', data = null } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

function sendError(res, { statusCode = 500, message = 'Something went wrong', details = null } = {}) {
  const body = {
    success: false,
    message,
  };
  if (details) {
    body.details = details;
  }
  return res.status(statusCode).json(body);
}

module.exports = {
  AppError,
  sendSuccess,
  sendError,
};
