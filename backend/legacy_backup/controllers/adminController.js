import mongoose from 'mongoose';
import Property from '../models/Property.js';
import ResponseHandler from '../utils/responseHandler.js';
import { PROPERTY_STATUS } from '../utils/enums.js';
import { safeTrim } from '../utils/validationHelpers.js';

export const approveProperty = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return ResponseHandler.notFound(res, req.t('property.not_found'));

    const property = await Property.findById(id);
    if (!property) return ResponseHandler.notFound(res, req.t('property.not_found'));

    if (!Array.isArray(property.images) || property.images.length < 1) return ResponseHandler.validationError(res, req.t('property.create.images_required'));
    if (property.images.length > 4) return ResponseHandler.validationError(res, req.t('property.create.images_max_4'));

    property.status = PROPERTY_STATUS.PUBLISHED;
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.admin.approved'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.admin.approve_failed'), error);
  }
};

export const rejectProperty = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return ResponseHandler.notFound(res, req.t('property.not_found'));

    const property = await Property.findById(id);
    if (!property) return ResponseHandler.notFound(res, req.t('property.not_found'));

    const reason = safeTrim(req.body?.reason);
    property.status = PROPERTY_STATUS.REJECTED;
    property.details = {
      ...(property.details && typeof property.details === 'object' ? property.details : {}),
      rejectionReason: reason || undefined,
      rejectedAt: new Date().toISOString(),
    };
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.admin.rejected'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.admin.reject_failed'), error);
  }
};

export const listPropertiesForAdmin = async (req, res) => {
  try {
    const status = safeTrim(req.query?.status);
    const filter = {};
    if (status) filter.status = status;

    const items = await Property.find(filter).sort({ updatedAt: -1 }).select('-__v').lean();
    return ResponseHandler.success(res, items);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.admin.list_failed'), error);
  }
};
