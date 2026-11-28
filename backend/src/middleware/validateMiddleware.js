const ApiError = require('../utils/ApiError');

/**
 * Validate request body, query, or params against a Zod schema.
 * @param {import('zod').ZodTypeAny} schema
 * @param {'body'|'query'|'params'} [source='body']
 * @returns {import('express').RequestHandler}
 */
const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(new ApiError(400, 'Validation failed', formattedErrors));
  }

  req[source] = result.data;
  return next();
};

module.exports = { validate };
