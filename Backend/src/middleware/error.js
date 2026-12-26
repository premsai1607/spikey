export const notFound = (req, res) => res.status(404).json({ error: "Not found." });

// Express recognises error handlers by their four arguments.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status ?? 500;
  if (status >= 500) console.error(err);
  const message = err.type === "entity.parse.failed" ? "The request is not valid JSON." : err.message;
  res.status(status).json({ error: status === 500 ? "Something went wrong. Please try again." : message });
}
