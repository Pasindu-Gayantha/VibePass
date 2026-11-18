export function errorHandler(err, _req, res, _next) {
  console.error('API Error:', {
    name: err.name,
    message: err.message,
    code: err.code || 'UNKNOWN',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  if (err.name === 'ZodError') {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors ? err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })) : undefined,
    });
  }

  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    success: false,
    message: err.statusCode ? err.message : 'Internal server error',
  });
}
