import { AppError } from '../utils/AppError.js';
import ResponseHandler from '../utils/responseHandler.js';

/**
 * Middleware global Express pour la gestion centralisée des erreurs.
 * Attrape les AppError (et sous-classes) lancées depuis n'importe quel controller ou service.
 * Les erreurs inconnues (non opérationnelles) sont traitées comme erreurs 500.
 *
 * Montez CE middleware en dernier dans server.js :
 *   app.use(errorMiddleware);
 */
// eslint-disable-next-line no-unused-vars
const errorMiddleware = (err, req, res, next) => {
  // AppError (ValidationError, NotFoundError, etc.)
  if (err instanceof AppError) {
    const message = req.t ? req.t(err.i18nKey, err.i18nParams) : err.i18nKey;

    switch (err.statusCode) {
      case 400:
        return err.fields?.length
          ? ResponseHandler.validationErrorWithMessage(res, message, err.fields)
          : ResponseHandler.validationError(res, message);
      case 401:
        return ResponseHandler.unauthorized(res, message);
      case 403:
        return ResponseHandler.forbidden(res, message);
      case 404:
        return ResponseHandler.notFound(res, message);
      case 409:
        return ResponseHandler.conflict(res, message);
      case 429:
        return ResponseHandler.tooManyRequests(res, message);
      default:
        return ResponseHandler.serverError(res, message);
    }
  }

  // Erreur Mongoose 11000 (duplicate key)
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const message = req.t
      ? req.t(`auth.register.${field}_taken`, {}, req.t('request.validation_error'))
      : `Duplicate value for ${field}.`;
    return ResponseHandler.conflict(res, message);
  }

  // Erreur inconnue / non opérationnelle
  return ResponseHandler.serverError(
    res,
    req.t ? req.t('request.validation_error') : 'An unexpected error occurred.',
    err
  );
};

export default errorMiddleware;
