/** An error whose message is safe to show to the user. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** For router.param("id"): turns the id into a number, or replies 404 when it cannot be one. */
export function numericId(req, res, next, id) {
  if (!/^\d{1,9}$/.test(id)) throw new HttpError(404, "Not found.");
  req.params.id = Number(id);
  next();
}

export function found(value, what) {
  if (!value) throw new HttpError(404, `${what} not found.`);
  return value;
}
