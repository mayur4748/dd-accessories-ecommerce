'use strict';

const ApiError = require('../utils/ApiError');

// Validates a request segment against a Joi schema and replaces it with the
// sanitized value. Usage: validate(schema, 'body' | 'query' | 'params')
function validate(schema, property = 'body') {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
      convert: true,
    });
    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message.replace(/"/g, ''),
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    req[property] = value;
    return next();
  };
}

module.exports = validate;
