/**
 * Request validation middleware factory. Pass a Zod schema keyed by request
 * part; validated + coerced values are written back onto req.
 *
 *   router.post('/', validate({ body: createSchema }), controller)
 */
export const validate = (schemas) => (req, res, next) => {
  try {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.query) req.query = schemas.query.parse(req.query);
    if (schemas.params) req.params = schemas.params.parse(req.params);
    next();
  } catch (err) {
    next(err); // ZodError → handled centrally in error middleware
  }
};
