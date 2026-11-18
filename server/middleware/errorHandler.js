export function errorHandler(err, _req, res, _next) {
  // Check for Zod validation errors across versions
  const isZod =
    err.name === 'ZodError' ||
    err.constructor?.name === 'ZodError' ||
    Array.isArray(err.issues);

  if (isZod) {
    const rawIssues = err.issues || err.errors || [];
    const formattedErrors = rawIssues.map((e) => ({
      field: Array.isArray(e.path) ? e.path.join('.') : String(e.path || ''),
      message: e.message,
    }));

    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: formattedErrors,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.statusCode ? err.message : 'Internal server error',
  });
}
