const ApiError = require('../utils/ApiError');

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.') || 'body',
    message: issue.message,
  }));
}

function validate(schemas) {
  return function validateMiddleware(req, _res, next) {
    const targets = ['body', 'query', 'params'];
    const details = [];

    for (const target of targets) {
      if (!schemas[target]) continue;
      const result = schemas[target].safeParse(req[target]);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues));
      } else {
        req[target] = result.data;
      }
    }

    if (details.length > 0) {
      return next(new ApiError(400, 'Validation failed', details));
    }

    return next();
  };
}

module.exports = validate;
