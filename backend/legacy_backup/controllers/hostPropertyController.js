import mongoose from 'mongoose';
import Property from '../models/Property.js';
import PropertyCategory from '../models/PropertyCategory.js';
import ResponseHandler from '../utils/responseHandler.js';
import { BILLING_UNIT, BOOKING_FLOW, PROPERTY_STATUS, PROPERTY_TYPES, USER_TYPES } from '../utils/enums.js';
import { safeTrim, readBodyValue, normalizeIncomingBody, parseNumberOrNull } from '../utils/validationHelpers.js';

// ========== AUTH GUARDS ==========

const requireHost = (req, res) => {
  if (!req.user || req.userType !== USER_TYPES.HOST) {
    return ResponseHandler.unauthorized(res, req.t('auth.middleware.missing_token'));
  }
  return null;
};

// ========== PROPERTY HELPERS ==========

const ALLOWED_HOST_PROPERTY_TYPES = [PROPERTY_TYPES.MEUBLES, PROPERTY_TYPES.NON_MEUBLES];

const normalizeStayType = (v) => {
  const s = safeTrim(v).toLowerCase();
  if (s === 'short' || s === 'court') return 'short';
  if (s === 'long' || s === 'longs' || s === 'long_sejour') return 'long';
  return null;
};

const normalizeCoords = (lng, lat) => {
  const lngN = Number(lng);
  const latN = Number(lat);
  if (!Number.isFinite(lngN) || !Number.isFinite(latN)) return null;
  return [lngN, latN];
};

const normalizeAmenities = (value) => {
  if (Array.isArray(value)) return value.map((item) => safeTrim(item)).filter(Boolean);
  if (typeof value === 'string') return value.split(',').map((item) => safeTrim(item)).filter(Boolean);
  return [];
};

const setDetails = (property, patch) => {
  const current = property.details && typeof property.details === 'object' ? property.details : {};
  const next = { ...current };
  Object.entries(patch || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') delete next[key];
    else next[key] = value;
  });
  property.details = next;
};

const getFieldLabel = (req, field) => req.t(`property.host.field.${field}`);

const buildFieldErrors = (req, missingFields) =>
  missingFields.map((field) => ({ field, code: 'REQUIRED', message: getFieldLabel(req, field) }));

const getPropertyDetails = (property) =>
  property?.details && typeof property.details === 'object' ? property.details : {};

const getPropertyState = (property) => {
  const details = getPropertyDetails(property);
  return {
    title: safeTrim(property.title),
    propertyType: safeTrim(property.propertyType),
    categoryId: property.categoryId ? String(property.categoryId) : '',
    shortDescription: safeTrim(details.shortDescription),
    longDescription: safeTrim(property.description),
    pricePerNight: Number.isFinite(Number(property.price)) ? Number(property.price) : null,
    fees: parseNumberOrNull(details.fees),
    availability: safeTrim(details.availability),
    cancellationPolicy: safeTrim(details.cancellationPolicy),
    deposit: parseNumberOrNull(details.deposit),
    minMonths: parseNumberOrNull(details.minMonths),
    specialConditions: safeTrim(details.specialConditions),
    houseRules: safeTrim(details.houseRules),
    city: safeTrim(property.city),
    zone: safeTrim(property.zone),
    locationDescription: safeTrim(details.locationDescription),
    amenities: normalizeAmenities(details.amenities),
    additionalNotes: safeTrim(details.additionalNotes),
    imagesCount: Array.isArray(property.images) ? property.images.length : 0,
  };
};

const hasValue = (state, field) => {
  if (field === 'images') return state.imagesCount > 0;
  if (field === 'amenities') return Array.isArray(state.amenities) && state.amenities.length > 0;
  if (['pricePerNight', 'fees', 'deposit', 'minMonths'].includes(field)) return state[field] !== null && state[field] !== undefined;
  return Boolean(state[field]);
};

const getMissingFieldsForStep = (property, step) => {
  const state = getPropertyState(property);
  const type = state.propertyType;
  const isNonMeubles = type === PROPERTY_TYPES.NON_MEUBLES;

  if (!ALLOWED_HOST_PROPERTY_TYPES.includes(type)) return ['propertyType'];

  let required = [];
  if (step === 1) required = ['title', 'propertyType', 'categoryId', 'shortDescription', 'longDescription'];
  else if (step === 2) required = isNonMeubles ? ['pricePerNight', 'deposit', 'minMonths', 'specialConditions', 'houseRules'] : ['pricePerNight', 'fees', 'availability', 'cancellationPolicy'];
  else if (step === 3) required = isNonMeubles ? ['city', 'zone', 'locationDescription', 'amenities'] : ['city', 'zone', 'locationDescription'];
  else if (step === 4) required = ['houseRules', 'additionalNotes', 'images'];

  return required.filter((field) => !hasValue(state, field));
};

const getHighestCompletedStep = (property) => {
  let completed = 0;
  for (let step = 1; step <= 4; step += 1) {
    if (getMissingFieldsForStep(property, step).length === 0) completed = step;
    else break;
  }
  return completed;
};

const ensureStepCompletion = (req, res, property, step) => {
  const missing = getMissingFieldsForStep(property, step);
  if (!missing.length) return true;
  const missingLabels = missing.map((field) => getFieldLabel(req, field)).join(', ');
  return ResponseHandler.validationErrorWithMessage(res, req.t('property.host.step.incomplete', { step, missing: missingLabels }), buildFieldErrors(req, missing));
};

const ensurePreviousStepCompleted = (req, res, property, targetStep) => {
  const previousStep = targetStep - 1;
  if (previousStep < 1) return true;
  const missing = getMissingFieldsForStep(property, previousStep);
  if (!missing.length) return true;
  const missingLabels = missing.map((field) => getFieldLabel(req, field)).join(', ');
  return ResponseHandler.validationErrorWithMessage(res, req.t('property.host.step.previous_incomplete', { step: targetStep, previous: previousStep, missing: missingLabels }), buildFieldErrors(req, missing));
};

const validateAllowedPropertyType = (req, res, propertyType) => {
  if (!Object.values(PROPERTY_TYPES).includes(propertyType)) return ResponseHandler.validationError(res, req.t('property.create.invalid_property_type'));
  if (!ALLOWED_HOST_PROPERTY_TYPES.includes(propertyType)) return ResponseHandler.validationError(res, req.t('property.host.invalid_listing_type'));
  return null;
};

const findPropertyOrFail = async (req, res, id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    ResponseHandler.notFound(res, req.t('property.not_found'));
    return null;
  }
  const property = await Property.findOne({ _id: id, hostId: req.user._id });
  if (!property) {
    ResponseHandler.notFound(res, req.t('property.not_found'));
    return null;
  }
  return property;
};

// ========== CONTROLLERS ==========

export const createPropertyDraft = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const body = normalizeIncomingBody(req.body);
    const uploadedUrls = (req.files || []).map((f) => f.path || f.secure_url || f.url).filter(Boolean);

    if (uploadedUrls.length > 4) return ResponseHandler.validationError(res, req.t('property.create.images_max_4'));

    const rawPropertyType = readBodyValue(body, ['propertyType', 'property_type', 'type']);
    const rawCategoryId = readBodyValue(body, ['categoryId', 'category_id', 'category', 'categoryID']);
    const propertyType = safeTrim(rawPropertyType);
    const categoryId = rawCategoryId === undefined || rawCategoryId === null ? '' : String(rawCategoryId).trim();
    const title = safeTrim(body.title) || req.t('property.host.default_title');

    const missing = [];
    if (!propertyType) missing.push('propertyType');
    if (!categoryId) missing.push('categoryId');

    if (missing.length) {
      const missingLabels = missing.map((field) => getFieldLabel(req, field)).join(', ');
      return ResponseHandler.validationErrorWithMessage(res, req.t('property.create.missing_fields_with_names', { missing: missingLabels }), buildFieldErrors(req, missing));
    }

    const typeErr = validateAllowedPropertyType(req, res, propertyType);
    if (typeErr) return typeErr;

    if (!mongoose.Types.ObjectId.isValid(categoryId)) return ResponseHandler.validationError(res, req.t('property.create.invalid_category'));

    const cat = await PropertyCategory.findById(categoryId).select('_id imagePath');
    if (!cat) return ResponseHandler.validationError(res, req.t('property.create.invalid_category'));
    if (!cat.imagePath) return ResponseHandler.validationError(res, req.t('property.category.image_required'));

    const stayType = normalizeStayType(body.stayType) || (propertyType === PROPERTY_TYPES.NON_MEUBLES ? 'long' : 'short');
    const initialPrice = parseNumberOrNull(body.price) ?? parseNumberOrNull(body.pricePerNight) ?? 0;

    const property = await Property.create({
      hostId: req.user._id,
      propertyType,
      categoryId: cat._id,
      title,
      description: safeTrim(body.description || body.longDescription) || '',
      price: Math.max(0, Number(initialPrice)),
      images: uploadedUrls,
      status: PROPERTY_STATUS.PENDING,
      billingUnit: propertyType === PROPERTY_TYPES.NON_MEUBLES ? BILLING_UNIT.MONTH : BILLING_UNIT.NIGHT,
      bookingFlow: BOOKING_FLOW.RENT,
      details: { stayType, shortDescription: safeTrim(body.shortDescription) || undefined, creationStep: 0 },
    });

    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.created(res, req.t('property.create.pending_success'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.create.failed'), error);
  }
};

export const getMyProperties = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const items = await Property.find({ hostId: req.user._id }).sort({ updatedAt: -1 }).select('-__v').lean();
    return ResponseHandler.success(res, items);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.list.failed'), error);
  }
};

export const getMyPropertyById = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    return ResponseHandler.success(res, property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.get.failed'), error);
  }
};

export const updatePropertyStep1 = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    const body = normalizeIncomingBody(req.body);
    const title = safeTrim(readBodyValue(body, ['title']));
    const propertyType = safeTrim(readBodyValue(body, ['propertyType', 'property_type', 'type']));
    const categoryId = readBodyValue(body, ['categoryId', 'category_id', 'category', 'categoryID']);
    const shortDescription = safeTrim(readBodyValue(body, ['shortDescription', 'short_description']));
    const longDescription = safeTrim(readBodyValue(body, ['longDescription', 'long_description', 'description']));

    if (title) property.title = title;

    if (propertyType) {
      const typeErr = validateAllowedPropertyType(req, res, propertyType);
      if (typeErr) return typeErr;
      property.propertyType = propertyType;
    }

    if (categoryId) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) return ResponseHandler.validationError(res, req.t('property.create.invalid_category'));
      const cat = await PropertyCategory.findById(categoryId).select('_id');
      if (!cat) return ResponseHandler.validationError(res, req.t('property.create.invalid_category'));
      property.categoryId = cat._id;
    }

    if (longDescription) property.description = longDescription;
    if (shortDescription) setDetails(property, { shortDescription });

    const stepCompletionErr = ensureStepCompletion(req, res, property, 1);
    if (stepCompletionErr !== true) return stepCompletionErr;

    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.host.step1.updated'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.host.step1.failed'), error);
  }
};

export const updatePropertyStep2 = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    const typeErr = validateAllowedPropertyType(req, res, safeTrim(property.propertyType));
    if (typeErr) return typeErr;

    const previousErr = ensurePreviousStepCompleted(req, res, property, 2);
    if (previousErr !== true) return previousErr;

    const isNonMeubles = property.propertyType === PROPERTY_TYPES.NON_MEUBLES;
    const pricePerNight = parseNumberOrNull(req.body?.pricePerNight);
    const fees = parseNumberOrNull(req.body?.fees);
    const deposit = parseNumberOrNull(req.body?.deposit);
    const minMonths = parseNumberOrNull(req.body?.minMonths);
    const availability = safeTrim(req.body?.availability);
    const cancellationPolicy = safeTrim(req.body?.cancellationPolicy);
    const specialConditions = safeTrim(req.body?.specialConditions);
    const houseRules = safeTrim(req.body?.houseRules);

    if (pricePerNight != null) {
      property.price = Math.max(0, pricePerNight);
      property.billingUnit = isNonMeubles ? BILLING_UNIT.MONTH : BILLING_UNIT.NIGHT;
      property.bookingFlow = BOOKING_FLOW.RENT;
    }

    setDetails(property, {
      ...(fees != null ? { fees: Math.max(0, fees) } : {}),
      ...(deposit != null ? { deposit: Math.max(0, deposit) } : {}),
      ...(minMonths != null ? { minMonths: Math.max(0, minMonths) } : {}),
      ...(availability ? { availability } : {}),
      ...(cancellationPolicy ? { cancellationPolicy } : {}),
      ...(specialConditions ? { specialConditions } : {}),
      ...(houseRules ? { houseRules } : {}),
    });

    const stepCompletionErr = ensureStepCompletion(req, res, property, 2);
    if (stepCompletionErr !== true) return stepCompletionErr;

    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.host.step2.updated'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.host.step2.failed'), error);
  }
};

export const updatePropertyStep3 = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    const typeErr = validateAllowedPropertyType(req, res, safeTrim(property.propertyType));
    if (typeErr) return typeErr;

    const previousErr = ensurePreviousStepCompleted(req, res, property, 3);
    if (previousErr !== true) return previousErr;

    const city = safeTrim(req.body?.city);
    const zone = safeTrim(req.body?.zone);
    const addressText = safeTrim(req.body?.addressText);
    const locationDescription = safeTrim(req.body?.locationDescription);
    const accessInstructions = safeTrim(req.body?.accessInstructions);
    const amenities = normalizeAmenities(req.body?.amenities);

    if (city) property.city = city;
    if (zone) property.zone = zone;
    if (addressText) property.addressText = addressText;

    const coords = normalizeCoords(req.body?.lng, req.body?.lat);
    if (coords) property.location = { type: 'Point', coordinates: coords };

    setDetails(property, {
      ...(locationDescription ? { locationDescription } : {}),
      ...(accessInstructions ? { accessInstructions } : {}),
      ...(amenities.length ? { amenities } : {}),
    });

    const stepCompletionErr = ensureStepCompletion(req, res, property, 3);
    if (stepCompletionErr !== true) return stepCompletionErr;

    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.host.step3.updated'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.host.step3.failed'), error);
  }
};

export const updatePropertyStep4 = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    const typeErr = validateAllowedPropertyType(req, res, safeTrim(property.propertyType));
    if (typeErr) return typeErr;

    const previousErr = ensurePreviousStepCompleted(req, res, property, 4);
    if (previousErr !== true) return previousErr;

    const uploadedUrls = (req.files || []).map((f) => f.path || f.secure_url || f.url).filter(Boolean);

    if (uploadedUrls.length) {
      const existingCount = Array.isArray(property.images) ? property.images.length : 0;
      if (existingCount + uploadedUrls.length > 4) return ResponseHandler.validationError(res, req.t('property.create.images_max_4'));
      property.images = [...(property.images || []), ...uploadedUrls];
    }

    const houseRules = safeTrim(req.body?.houseRules);
    const additionalNotes = safeTrim(req.body?.additionalNotes);

    setDetails(property, {
      ...(houseRules ? { houseRules } : {}),
      ...(additionalNotes ? { additionalNotes } : {}),
    });

    const stepCompletionErr = ensureStepCompletion(req, res, property, 4);
    if (stepCompletionErr !== true) return stepCompletionErr;

    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.host.step4.updated'), property);
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.host.step4.failed'), error);
  }
};

export const uploadPropertyImagesForHost = async (req, res) => {
  try {
    const authErr = requireHost(req, res);
    if (authErr) return authErr;

    const property = await findPropertyOrFail(req, res, req.params.id);
    if (!property) return;

    const urls = (req.files || []).map((f) => f.path || f.secure_url || f.url).filter(Boolean);
    if (!urls.length) return ResponseHandler.validationError(res, req.t('property.images.none_uploaded'));

    const existingCount = Array.isArray(property.images) ? property.images.length : 0;
    if (existingCount + urls.length > 4) return ResponseHandler.validationError(res, req.t('property.create.images_max_4'));

    property.images = [...(property.images || []), ...urls];
    setDetails(property, { creationStep: getHighestCompletedStep(property) });
    await property.save();

    return ResponseHandler.successWithMessage(res, req.t('property.images.uploaded'), { images: property.images });
  } catch (error) {
    return ResponseHandler.serverError(res, req.t('property.images.upload_failed'), error);
  }
};

