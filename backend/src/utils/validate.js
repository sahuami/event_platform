const { AppError } = require('./apiResponse');

function validateBody(schema, body) {
  const { error, value } = schema.validate(body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((item) => ({
      field: item.path.join('.'),
      message: item.message.replace(/"/g, ''),
    }));
    throw new AppError(details[0]?.message || 'Validation failed', 400, details);
  }

  return value;
}

module.exports = { validateBody };
