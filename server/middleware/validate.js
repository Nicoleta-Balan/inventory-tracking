/**
 * Validation middleware: stops invalid requests with 400 before they reach the route.
 * Clean data is kept in res.locals, where the route handler reads it.
 */
const { HttpError } = require('../utils/HttpError');
const { checkCredentials } = require('../validation/authRules');
const { checkItem, checkListQuery, isValidId } = require('../validation/itemRules');

const hasErrors = (errors) => Object.keys(errors).length > 0;

function validateCredentials(req, res, next) {
  const { errors, credentials } = checkCredentials(req.body);
  if (hasErrors(errors)) throw new HttpError(400, 'Please correct the highlighted fields.', errors);
  res.locals.credentials = credentials;
  next();
}

function validateItem(req, res, next) {
  const { errors, item } = checkItem(req.body);
  if (hasErrors(errors)) throw new HttpError(400, 'Please correct the highlighted fields.', errors);
  res.locals.item = item;
  next();
}

function validateListQuery(req, res, next) {
  const { errors, options } = checkListQuery(req.query);
  if (hasErrors(errors)) throw new HttpError(400, 'Some search options are not valid.', errors);
  res.locals.options = options;
  next();
}

function validateId(req, res, next) {
  if (!isValidId(req.params.id)) throw new HttpError(400, 'The item id is not valid.');
  next();
}

module.exports = { validateCredentials, validateItem, validateListQuery, validateId };
