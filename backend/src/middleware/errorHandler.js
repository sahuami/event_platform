const multer = require('multer');
const { sendError } = require('../utils/apiResponse');

function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, { statusCode: 400, message: 'Uploaded file exceeds the 5MB limit' });
    }
    return sendError(res, { statusCode: 400, message: err.message });
  }

  if (err && err.statusCode) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      details: err.details || null,
    });
  }

  console.error('Unhandled error:', err);
  return sendError(res, {
    statusCode: 500,
    message: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error',
  });
}

module.exports = { errorHandler };
