/**
 * An error that knows its HTTP status code.
 * `errors` is an optional map: field name -> message for that field.
 */
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

module.exports = { HttpError };
