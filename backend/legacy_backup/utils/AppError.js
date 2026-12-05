export class AppError extends Error {
  constructor(i18nKey, options = {}) {
    super(i18nKey);
    this.name = 'AppError';
    this.statusCode = options.statusCode || 500;
    this.errorCode = options.errorCode || 'INTERNAL_ERROR';
    this.i18nKey = i18nKey;
    this.i18nParams = options.i18nParams || {};
    this.fields = options.fields || null;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(i18nKey, fields = []) {
    super(i18nKey, { statusCode: 400, errorCode: 'VALIDATION_ERROR', fields });
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(i18nKey) {
    super(i18nKey, { statusCode: 404, errorCode: 'NOT_FOUND' });
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(i18nKey) {
    super(i18nKey, { statusCode: 401, errorCode: 'UNAUTHORIZED' });
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(i18nKey) {
    super(i18nKey, { statusCode: 403, errorCode: 'FORBIDDEN' });
    this.name = 'ForbiddenError';
  }
}

export class ConflictError extends AppError {
  constructor(i18nKey) {
    super(i18nKey, { statusCode: 409, errorCode: 'CONFLICT' });
    this.name = 'ConflictError';
  }
}

export class TooManyRequestsError extends AppError {
  constructor(i18nKey) {
    super(i18nKey, { statusCode: 429, errorCode: 'TOO_MANY_REQUESTS' });
    this.name = 'TooManyRequestsError';
  }
}

