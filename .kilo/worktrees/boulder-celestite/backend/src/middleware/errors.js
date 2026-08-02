export function notFound(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}
export function errorHandler(error, _req, res, _next) {
  const status = error.status || (error.name === "ValidationError" ? 422 : error.name === "CastError" ? 400 : 500);
  const errors = error.errors ? Object.values(error.errors).map(item => ({
    field: item.path,
    message: item.message
  })) : error.errors || [];
  res.status(status).json({
    success: false,
    message: error.message || "Unexpected server error",
    errors
  });
}
