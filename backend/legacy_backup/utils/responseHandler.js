import config from '../config/index.js';
import { StatusCodes } from 'http-status-codes';

const meta = () => ({ timestamp: new Date().toISOString() });

const ok = (res, statusCode, body) => res.status(statusCode).json({ ...body, meta: meta() });

class ResponseHandler {
  //  Succès 

  /** GET  donnée sans message */
  static success(res, data, statusCode = StatusCodes.OK) {
    return ok(res, statusCode, { success: true, message: null, code: statusCode, errorKey: null, errorCode: null, data, errors: null });
  }

  /** POST/PUT  message + donnée optionnelle */
  static successWithData(res, data, message = null, statusCode = StatusCodes.OK) {
    return ok(res, statusCode, { success: true, message, code: statusCode, errorKey: null, errorCode: null, data, errors: null });
  }

  /** Alias  même signature inversée (message, data) */
  static successWithMessage(res, message, data = null, statusCode = StatusCodes.OK) {
    return ResponseHandler.successWithData(res, data, message, statusCode);
  }

  /** 201 Created */
  static created(res, message, data) {
    return ResponseHandler.successWithData(res, data, message, StatusCodes.CREATED);
  }

  /** Pagination */
  static successWithPagination(res, items, pagination, statusCode = StatusCodes.OK) {
    return ok(res, statusCode, {
      success: true,
      message: null,
      code: statusCode,
      errorKey: null,
      errorCode: null,
      data: {
        items,
        pagination: {
          currentPage: pagination.currentPage,
          pageSize: pagination.pageSize,
          totalItems: pagination.totalItems,
          totalPages: pagination.totalPages,
          hasNextPage: pagination.hasNextPage,
          hasPrevPage: pagination.hasPrevPage,
        },
      },
      errors: null,
    });
  }

  //  Erreurs 

  static validationError(res, message) {
    return ok(res, StatusCodes.BAD_REQUEST, { success: false, message, code: StatusCodes.BAD_REQUEST, errorKey: 'VALIDATION_ERROR', errorCode: 'VALIDATION_ERROR', data: null, errors: null });
  }

  static validationErrorWithMessage(res, message, fieldErrors = null) {
    return ok(res, StatusCodes.BAD_REQUEST, { success: false, message, code: StatusCodes.BAD_REQUEST, errorKey: 'VALIDATION_ERROR', errorCode: 'VALIDATION_ERROR', data: null, errors: Array.isArray(fieldErrors) ? fieldErrors : null });
  }

  static notFound(res, message = 'Resource not found') {
    return ok(res, StatusCodes.NOT_FOUND, { success: false, message, code: StatusCodes.NOT_FOUND, errorKey: 'NOT_FOUND', errorCode: 'NOT_FOUND', data: null, errors: null });
  }

  static unauthorized(res, message = 'Unauthorized access') {
    return ok(res, StatusCodes.UNAUTHORIZED, { success: false, message, code: StatusCodes.UNAUTHORIZED, errorKey: 'UNAUTHORIZED', errorCode: 'UNAUTHORIZED', data: null, errors: null });
  }

  static forbidden(res, message) {
    return ok(res, StatusCodes.FORBIDDEN, { success: false, message, code: StatusCodes.FORBIDDEN, errorKey: 'FORBIDDEN', errorCode: 'FORBIDDEN', data: null, errors: null });
  }

  static conflict(res, message, fieldErrors = null) {
    return ok(res, StatusCodes.CONFLICT, { success: false, message, code: StatusCodes.CONFLICT, errorKey: 'CONFLICT', errorCode: 'CONFLICT', data: null, errors: Array.isArray(fieldErrors) ? fieldErrors : null });
  }

  static tooManyRequests(res, message = 'Too many requests. Please try again later.') {
    return ok(res, StatusCodes.TOO_MANY_REQUESTS, { success: false, message, code: StatusCodes.TOO_MANY_REQUESTS, errorKey: 'TOO_MANY_REQUESTS', errorCode: 'TOO_MANY_REQUESTS', data: null, errors: null });
  }

  static serverError(res, message = 'Internal server error', errorDetails = null) {
    const body = { success: false, message, code: StatusCodes.INTERNAL_SERVER_ERROR, errorKey: 'INTERNAL_SERVER_ERROR', errorCode: 'INTERNAL_SERVER_ERROR', data: null, errors: null };
    if (errorDetails && config.env === 'development') {
      body.errors = [{ code: 'INTERNAL_ERROR', message: errorDetails.message || String(errorDetails), stack: errorDetails.stack }];
    }
    return ok(res, StatusCodes.INTERNAL_SERVER_ERROR, body);
  }

  /** Generic error (kept for compat) */
  static error(res, message, statusCode = StatusCodes.INTERNAL_SERVER_ERROR, errorDetails = null) {
    return ResponseHandler.serverError(res, message, errorDetails);
  }
}

export default ResponseHandler;
