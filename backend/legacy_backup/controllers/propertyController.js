import mongoose from 'mongoose';
import Property from '../models/Property.js';
import HostAccount from '../models/HostAccount.js';
import PropertyCategory from '../models/PropertyCategory.js';
import ClientPropertyState from '../models/ClientPropertyState.js';
import ResponseHandler from '../utils/responseHandler.js';
import { PROPERTY_TYPES, PROPERTY_STATUS, USER_TYPES } from '../utils/enums.js';
import {
  parsePositiveInt,
  parseBool,
  buildPropertyShortDetails,
  buildPropertyReviewsDetails,
} from '../utils/propertyFormatters.js';
import {
  tryAttachClientFromBearer,
  getOptionalClientId,
  authOr401,
  buildGeoFilter,
} from '../utils/propertyHelpers.js';

// ---------------------------------------------------------------------------
// listProperties — GET /api/properties
// ---------------------------------------------------------------------------
export const listProperties = async (req, res) => {
  try {
    await tryAttachClientFromBearer(req);

    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 20, { min: 1, max: 50 });

    const favorites = parseBool(req.query.favorites);
    const recent = parseBool(req.query.recent);

    if (favorites && recent) {
      return ResponseHandler.validationError(
        res,
        req.t ? req.t('property.filters.invalid_flags') : 'Invalid filters.'
      );
    }

    if ((favorites || recent) && (!req.user || req.userType !== USER_TYPES.CLIENT)) {
      return authOr401(req, res);
    }

    const baseFilter = { status: 'published' };

    // price filters
    if (req.query.minPrice !== undefined) {
      const minPrice = Number(req.query.minPrice);
      if (!Number.isNaN(minPrice) && minPrice >= 0) {
        baseFilter.price = { ...baseFilter.price, $gte: minPrice };
      }
    }
    if (req.query.maxPrice !== undefined) {
      const maxPrice = Number(req.query.maxPrice);
      if (!Number.isNaN(maxPrice) && maxPrice >= 0) {
        baseFilter.price = { ...baseFilter.price, $lte: maxPrice };
      }
    }

    // details filters (capacity, rooms, beds)
    if (req.query.capacity !== undefined) {
      const capacity = Number(req.query.capacity);
      if (!Number.isNaN(capacity) && capacity >= 0) {
        baseFilter['details.capacity'] = { $gte: capacity };
      }
    }
    if (req.query.rooms !== undefined) {
      const rooms = Number(req.query.rooms);
      if (!Number.isNaN(rooms) && rooms >= 0) {
        baseFilter['details.rooms'] = { $gte: rooms };
      }
    }
    if (req.query.beds !== undefined) {
      const beds = Number(req.query.beds);
      if (!Number.isNaN(beds) && beds >= 0) {
        baseFilter['details.beds'] = { $gte: beds };
      }
    }

    // propertyType enum filter
    if (typeof req.query.propertyType === 'string' && req.query.propertyType.trim().length) {
      const pt = req.query.propertyType.trim();
      if (!Object.values(PROPERTY_TYPES).includes(pt)) {
        return ResponseHandler.validationError(
          res,
          req.t ? req.t('property.filters.invalid') : 'Invalid propertyType.'
        );
      }
      baseFilter.propertyType = pt;
    }

    // category filter
    const categorySlug =
      typeof req.query.category === 'string' && req.query.category.trim().length
        ? req.query.category.trim().toLowerCase()
        : null;

    if (categorySlug) {
      const cat = await PropertyCategory.findOne({ slug: categorySlug }).select('_id');
      if (!cat) {
        return ResponseHandler.successWithPagination(res, [], {
          currentPage: page, pageSize: limit, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: page > 1,
        });
      }
      baseFilter.categoryId = cat._id;
    }

    const geoRes = buildGeoFilter(req);
    if (geoRes.error) {
      const key = geoRes.error === 'Invalid geo bounds params' ? 'property.geo.invalid_bounds' : 'property.geo.invalid_radius';
      return ResponseHandler.validationError(res, req.t ? req.t(key) : geoRes.error);
    }

    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';
    let sortSpec = { createdAt: -1 };
    if (sort === 'price_asc') sortSpec = { price: 1 };
    if (sort === 'price_desc') sortSpec = { price: -1 };
    if (sort === 'rating_desc') sortSpec = { ratingAvg: -1, ratingCount: -1 };

    // favorites / recent mode — driven by ClientPropertyState
    if (favorites || recent) {
      const clientId = req.user._id;
      const stateFilter = { clientId };
      if (favorites) stateFilter.isFavorite = true;
      if (recent) stateFilter.lastViewedAt = { $ne: null };

      const stateSort = recent ? { lastViewedAt: -1 } : { updatedAt: -1 };

      const totalItems = await ClientPropertyState.countDocuments(stateFilter);
      const totalPages = Math.ceil(totalItems / limit) || 0;

      const states = await ClientPropertyState.find(stateFilter)
        .sort(stateSort)
        .skip((page - 1) * limit)
        .limit(limit)
        .select('propertyId');

      const ids = states.map((s) => s.propertyId).filter(Boolean);
      if (!ids.length) {
        return ResponseHandler.successWithPagination(res, [], {
          currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1,
        });
      }

      const extraFilter = { ...baseFilter, ...geoRes.filter, _id: { $in: ids } };
      const properties = await Property.find(extraFilter)
        .populate('categoryId', 'slug title')
        .select('-__v')
        .lean();

      const byId = new Map(properties.map((p) => [String(p._id), p]));
      const ordered = ids.map((id) => byId.get(String(id))).filter(Boolean);

      return ResponseHandler.successWithPagination(res, ordered, {
        currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1,
      });
    }

    // normal catalog
    const filter = { ...baseFilter, ...geoRes.filter };
    const totalItems = await Property.countDocuments(filter);
    const totalPages = Math.ceil(totalItems / limit) || 0;

    const items = await Property.find(filter)
      .sort(sortSpec)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('categoryId', 'slug title')
      .select('-__v')
      .lean();

    return ResponseHandler.successWithPagination(res, items, {
      currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1,
    });
  } catch (error) {
    console.error('listProperties error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.list.failed') : 'Failed to fetch properties. Please try again later.',
      error
    );
  }
};

// ---------------------------------------------------------------------------
// getPropertyById — GET /api/properties/:id
// ---------------------------------------------------------------------------
export const getPropertyById = async (req, res) => {
  try {
    await tryAttachClientFromBearer(req);

    const { id } = req.params;
    const isValidId = mongoose.Types.ObjectId.isValid(id);
    console.debug('getPropertyById: id=', id, 'isValidObjectId=', isValidId);

    if (!isValidId) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const property = await Property.findById(id)
      .populate('categoryId', 'slug title')
      .select('-__v')
      .lean();

    if (!property) {
      try {
        const exists = await Property.exists({ _id: id });
        console.debug('getPropertyById: existsById=', Boolean(exists));
      } catch (err) {
        console.warn('getPropertyById: exists check failed', err?.message || err);
      }
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const clientId = getOptionalClientId(req);
    if (!clientId) {
      return ResponseHandler.success(res, { ...property, isFavorite: null });
    }

    let isFavorite = false;
    try {
      const now = new Date();
      const state = await ClientPropertyState.findOne({ clientId, propertyId: property._id })
        .select('isFavorite lastViewedAt');
      isFavorite = Boolean(state?.isFavorite);

      const shouldUpdate =
        !state?.lastViewedAt ||
        now.getTime() - new Date(state.lastViewedAt).getTime() > 30 * 60 * 1000;

      if (shouldUpdate) {
        await ClientPropertyState.updateOne(
          { clientId, propertyId: property._id },
          { $set: { lastViewedAt: now } },
          { upsert: true }
        );
      }

      const ClientAccount = (await import('../models/ClientAccount.js')).default;
      await ClientAccount.updateOne(
        { _id: clientId },
        {
          $push: {
            propertyViewHistory: {
              $each: [{ propertyId: property._id, viewedAt: now }],
              $sort: { viewedAt: -1 },
              $slice: 200,
            },
          },
        }
      );
    } catch (e) {
      console.warn('getPropertyById state tracking failed:', e?.message || e);
    }

    return ResponseHandler.success(res, { ...property, isFavorite });
  } catch (error) {
    console.error('getPropertyById error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.get.failed') : 'Failed to fetch property. Please try again later.',
      error
    );
  }
};

// ---------------------------------------------------------------------------
// getPropertyShortDetails — GET /api/properties/:id/short-details
// ---------------------------------------------------------------------------
export const getPropertyShortDetails = async (req, res) => {
  try {
    await tryAttachClientFromBearer(req);

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const property = await Property.findById(id)
      .populate('categoryId', 'slug title')
      .select('-__v')
      .lean();

    if (!property) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const host = await HostAccount.findById(property.hostId)
      .select('_id name profileImage')
      .lean();

    let isFavorite = null;
    const clientId = getOptionalClientId(req);
    if (clientId) {
      try {
        const state = await ClientPropertyState.findOne({ clientId, propertyId: property._id })
          .select('isFavorite')
          .lean();
        isFavorite = Boolean(state?.isFavorite);
      } catch (e) {
        console.warn('getPropertyShortDetails favorite lookup failed:', e?.message || e);
      }
    }

    const data = buildPropertyShortDetails(property, host, isFavorite);

    let messageKey = 'property.short_details.success';
    const { hasImages, hasHost, hasHostPhoto, hasCoordinates, hasEntryTerms } = data.resourceAvailability;

    if (!hasImages && !hasHost) messageKey = 'property.short_details.images_host_unavailable';
    else if (!hasImages) messageKey = 'property.short_details.images_unavailable';
    else if (!hasHost) messageKey = 'property.short_details.host_unavailable';
    else if (!hasHostPhoto) messageKey = 'property.short_details.host_photo_unavailable';
    else if (!hasCoordinates) messageKey = 'property.short_details.location_incomplete';
    else if (!hasEntryTerms) messageKey = 'property.short_details.entry_terms_incomplete';

    return ResponseHandler.successWithMessage(
      res,
      req.t ? req.t(messageKey, { title: property.title }) : 'Property short details retrieved successfully.',
      data
    );
  } catch (error) {
    console.error('getPropertyShortDetails error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.get.failed') : 'Failed to fetch property. Please try again later.',
      error
    );
  }
};

// ---------------------------------------------------------------------------
// getPropertyReviewsDetails — GET /api/properties/:id/reviews
// ---------------------------------------------------------------------------
export const getPropertyReviewsDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 5, { min: 1, max: 5 });
    const sort = typeof req.query.sort === 'string' ? req.query.sort.trim().toLowerCase() : 'recent';

    if (sort !== 'recent' && sort !== 'top_rated') {
      return ResponseHandler.validationError(
        res,
        req.t ? req.t('property.reviews.invalid_sort') : 'Invalid comments sort. Use recent or top_rated.'
      );
    }

    const property = await Property.findById(id)
      .select('title ratingAvg ratingCount details')
      .lean();

    if (!property) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const data = buildPropertyReviewsDetails(property, { page, limit, sort });
    const messageKey = data.comments.pagination.totalItems > 0 ? 'property.reviews.success' : 'property.reviews.empty';

    return ResponseHandler.successWithMessage(
      res,
      req.t ? req.t(messageKey, { title: property.title, count: data.comments.pagination.totalItems }) : 'Property reviews retrieved successfully.',
      data
    );
  } catch (error) {
    console.error('getPropertyReviewsDetails error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.reviews.failed') : 'Failed to fetch property reviews. Please try again later.',
      error
    );
  }
};

// ---------------------------------------------------------------------------
// setFavorite — POST /api/properties/:id/favorite
// ---------------------------------------------------------------------------
export const setFavorite = async (req, res) => {
  try {
    const authErr = authOr401(req, res);
    if (authErr) return authErr;

    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }

    const property = await Property.findOne({ _id: id, status: 'published' }).select('title').lean();
    if (!property) {
      return ResponseHandler.notFound(res, req.t ? req.t('property.not_found') : 'Property not found');
    }
    const propertyTitle = property.title || '';

    // Default to TRUE (POST = add). Send { isFavorite: false } to remove.
    const raw = req.body?.isFavorite;
    let isFavorite;
    if (raw === undefined || raw === null) {
      isFavorite = true;
    } else if (typeof raw === 'string') {
      isFavorite = raw.trim().toLowerCase() !== 'false' && raw.trim() !== '0';
    } else {
      isFavorite = Boolean(raw);
    }

    await ClientPropertyState.updateOne(
      { clientId: req.user._id, propertyId: id },
      { $set: { isFavorite } },
      { upsert: true }
    );

    const msgKey = isFavorite ? 'property.favorite.added' : 'property.favorite.removed';
    const fallbackMsg = isFavorite
      ? `'${propertyTitle}' added to your favorites.`
      : `'${propertyTitle}' removed from your favorites.`;
    const message = req.t ? req.t(msgKey, { title: propertyTitle }) : fallbackMsg;

    return ResponseHandler.successWithMessage(res, message, { isFavorite, propertyTitle });
  } catch (error) {
    console.error('setFavorite error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.favorite.failed') : "Oops! Failed to update your favorites. Please try again later.",
      error
    );
  }
};

// ---------------------------------------------------------------------------
// getFavoritesByUserId — GET /api/properties/favorites/:userId
// ---------------------------------------------------------------------------
export const getFavoritesByUserId = async (req, res) => {
  try {
    const authErr = authOr401(req, res);
    if (authErr) return authErr;

    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return ResponseHandler.notFound(res, req.t ? req.t('client.not_found') : 'Client not found');
    }

    // Un client ne peut voir que ses propres favoris
    if (String(req.user._id) !== String(userId)) {
      return ResponseHandler.forbidden(
        res,
        req.t ? req.t('property.favorite.forbidden') : 'Access denied: you can only view your own favorites.'
      );
    }

    const page = parsePositiveInt(req.query.page, 1, { min: 1, max: 100000 });
    const limit = parsePositiveInt(req.query.limit, 20, { min: 1, max: 50 });

    const totalItems = await ClientPropertyState.countDocuments({ clientId: userId, isFavorite: true });
    const totalPages = Math.ceil(totalItems / limit) || 0;

    if (totalItems === 0) {
      const emptyMsg = req.t
        ? req.t('property.favorite.list.empty')
        : "Your favorites list is empty. Explore properties and save the ones you love! \u2764\uFE0F";
      return res.status(200).json({
        success: true, message: emptyMsg, code: 200, errorKey: null, errorCode: null,
        data: { items: [], pagination: { currentPage: page, pageSize: limit, totalItems: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
        errors: null, meta: { timestamp: new Date().toISOString() },
      });
    }

    const states = await ClientPropertyState.find({ clientId: userId, isFavorite: true })
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('propertyId')
      .lean();

    const propertyIds = states.map((s) => s.propertyId).filter(Boolean);

    if (!propertyIds.length) {
      return ResponseHandler.successWithPagination(res, [], {
        currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1,
      });
    }

    const properties = await Property.find({ _id: { $in: propertyIds }, status: PROPERTY_STATUS.PUBLISHED })
      .select('title price billingUnit ratingAvg ratingCount city zone images')
      .lean();

    const byId = new Map(properties.map((p) => [String(p._id), p]));
    const ordered = propertyIds
      .map((id) => {
        const p = byId.get(String(id));
        if (!p) return null;
        const firstImage = Array.isArray(p.images) && p.images.length ? p.images[0] : null;
        const { images: _removed, ...rest } = p;
        return { ...rest, firstImage };
      })
      .filter(Boolean);

    const successMsg = req.t
      ? (totalItems === 1
        ? req.t('property.favorite.list.success_one')
        : req.t('property.favorite.list.success_many', { count: totalItems }))
      : (totalItems === 1
        ? 'You have 1 property in your favorites.'
        : `You have ${totalItems} properties in your favorites.`);

    return res.status(200).json({
      success: true, message: successMsg, code: 200, errorKey: null, errorCode: null,
      data: {
        items: ordered,
        pagination: { currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
      },
      errors: null, meta: { timestamp: new Date().toISOString() },
    });
  } catch (error) {
    console.error('getFavoritesByUserId error:', error);
    return ResponseHandler.serverError(
      res,
      req.t ? req.t('property.favorite.list.failed') : 'Failed to fetch favorites. Please try again later.',
      error
    );
  }
};

