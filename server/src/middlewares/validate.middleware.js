function containsDollarOperator(value) {
  if (Array.isArray(value)) return value.some(containsDollarOperator);
  if (value && typeof value === 'object') {
    return Object.entries(value).some(([key, nested]) => key.includes('$') || containsDollarOperator(nested));
  }
  return false;
}

function validate(schema, source) {
  return (req, res, next) => {
    const target = source === 'query' ? req.query : req.body;

    if (containsDollarOperator(target)) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: { [source]: ['$ operator injection is not allowed'] },
      });
    }

    const result = schema.safeParse(target);
    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path.length ? issue.path.join('.') : source;
        errors[field] = issue.message;
      }
      return res.status(400).json({ message: 'Validation failed', errors });
    }

    if (source === 'query') req.validatedQuery = result.data;
    else req.body = result.data;
    next();
  };
}

export function validateBody(schema) {
  return validate(schema, 'body');
}

export function validateQuery(schema) {
  return validate(schema, 'query');
}
