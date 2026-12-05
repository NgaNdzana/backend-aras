import ResponseHandler from '../utils/responseHandler.js';
import { AppError } from '../utils/AppError.js';
import kycService from '../services/kycService.js';

function handleError(res, req, error, context = '') {
  if (error instanceof AppError) {
    const message = req.t(error.i18nKey, error.i18nParams);
    switch (error.statusCode) {
      case 400: return error.fields?.length
        ? ResponseHandler.validationErrorWithMessage(res, message, error.fields)
        : ResponseHandler.validationError(res, message);
      case 403: return ResponseHandler.forbidden(res, message);
      case 404: return ResponseHandler.notFound(res, message);
      case 409: return ResponseHandler.conflict(res, message, error.fields);
      default:  return ResponseHandler.serverError(res, message);
    }
  }
  return ResponseHandler.serverError(res, req.t(`kyc.${context}.failed`), error);
}

export const submitHostKyc = async (req, res) => {
  try {
    const result = await kycService.submitHostKyc({ userId: req.user?._id, files: req.files, body: req.body });
    return ResponseHandler.successWithData(res, result, req.t('kyc.submit.success'));
  } catch (error) {
    return handleError(res, req, error, 'submit');
  }
};

export const getKycStatus = async (req, res) => {
  try {
    const result = await kycService.getKycStatus(req.user?._id);
    return ResponseHandler.successWithData(res, result, req.t('kyc.status.success'));
  } catch (error) {
    return handleError(res, req, error, 'status');
  }
};

