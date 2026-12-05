import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';

import Property from '../models/Property.js';
import PropertyCategory from '../models/PropertyCategory.js';
import ClientPropertyState from '../models/ClientPropertyState.js';
import ResponseHandler from '../utils/responseHandler.js';
import { PROPERTY_TYPES, USER_TYPES } from '../utils/enums.js';
import config from '../config/index.js';
import clientService from '../services/clientService.js';
import { cacheService } from '../config/redisConfig.js';

const parseNumber = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const tryAttachClientFromBearer = async (req) => {
  if (req.user) return;

  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return;

  const token = auth.split(' ')[1];
  if (!token) return;

  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (!decoded?.id) return;
    if (decoded.userType !== USER_TYPES.CLIENT) return;

    const ClientAccount = (await import('../models/ClientAccount.js')).default;
    const user = await ClientAccount.findById(decoded.id).select('_id accountStatus isVerified');
    if (!user) return;

    req.user = user;
    req.userType = USER_TYPES.CLIENT;
  } catch {
    // ignore invalid/expired token on public endpoints
  }
};

const formatPriceText = (price, billingUnit = 'night') => {
  const amount = Number(price) || 0;

  const formatted = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(amount);

  let unit = '/ nuit';
  if (billingUnit === 'month') unit = '/ mois';
  if (billingUnit === 'day') unit = '/ jour';

  return `${formatted} FCFA ${unit}`;
};

const toPropertyCard = (p, { clientFavoriteByPropertyId = null, lat = null, lng = null } = {}) => {
  const images = Array.isArray(p.images) ? p.images.filter(Boolean) : [];
  const mainImage = images.length ? images[0] : null;

  let distanceKm = null;
  if (lat != null && lng != null && p?.location?.coordinates?.length === 2) {
    // p.location.coordinates = [lng, lat]
    const [plng, plat] = p.location.coordinates;
    const toRad = (x) => (x * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(plat - lat);
    const dLng = toRad(plng - lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat)) * Math.cos(toRad(plat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    distanceKm = Number((R * c).toFixed(1));
  }

  const id = p._id ? String(p._id) : String(p.id);
  const isFavorite = clientFavoriteByPropertyId ? Boolean(clientFavoriteByPropertyId.get(id)) : null;

  return {
    id,
    title: p.title,
    images,
    image: mainImage,
    price: p.price,
    billingUnit: p.billingUnit,
    priceText: formatPriceText(p.price, p.billingUnit),
    rating: p.ratingAvg ?? 0,
    reviewCount: p.ratingCount ?? 0,
    distanceKm,
    propertyType: p.propertyType,
    category: p.categoryId
      ? {
        id: String(p.categoryId._id || p.categoryId.id || p.categoryId),
        slug: p.categoryId.slug,
        title: p.categoryId.title,
      }
      : null,
    isFavorite,
  };
};

export const getClientHome = async (req, res) => {
  try {
    await tryAttachClientFromBearer(req);

    const pt = typeof req.query.propertyType === 'string' ? req.query.propertyType.trim() : '';
    if (!pt || !Object.values(PROPERTY_TYPES).includes(pt)) {
      return ResponseHandler.validationError(res, req.t('property.filters.invalid'));
    }

    const lat = parseNumber(req.query.lat);
    const lng = parseNumber(req.query.lng);
    const radiusKm = parseNumber(req.query.radiusKm) ?? 10;

    const geoEnabled = lat != null && lng != null;
    
    // Build cache key
    const cacheKey = `home:${pt}:${lat || 'none'}:${lng || 'none'}:${radiusKm}`;
    
    // Try to get from cache first (5 minutes TTL)
    let cachedData = await cacheService.get(cacheKey);
    if (cachedData && !req.user) {
      // Return cached data for non-authenticated users
      return ResponseHandler.success(res, cachedData);
    }

    // Cache categories separately (1 hour TTL)
    const categoriesCacheKey = `categories:${pt}`;
    let categories = await cacheService.get(categoriesCacheKey);
    
    if (!categories) {
      categories = await PropertyCategory.find({ allowedPropertyTypes: pt })
        .sort({ isStatic: -1, title: 1 })
        .select('_id slug title imagePath isStatic allowedPropertyTypes')
        .lean();
      
      await cacheService.set(categoriesCacheKey, categories, 3600); // 1 hour
    }

    const basePropertyFilter = {
      status: 'published',
      propertyType: pt,
    };

    // OPTIMIZATION: Use $facet to run all property queries in parallel with one DB call
    const geoFilter = geoEnabled && radiusKm > 0
      ? {
          location: {
            $geoWithin: {
              $centerSphere: [[lng, lat], radiusKm / 6378.1],
            },
          },
        }
      : null;

    const aggregationPipeline = [
      {
        $match: basePropertyFilter,
      },
      {
        $lookup: {
          from: 'propertycategories',
          localField: 'categoryId',
          foreignField: '_id',
          as: 'categoryData',
        },
      },
      {
        $unwind: {
          path: '$categoryData',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 1,
          title: 1,
          price: 1,
          billingUnit: 1,
          ratingAvg: 1,
          ratingCount: 1,
          location: 1,
          images: 1,
          propertyType: 1,
          createdAt: 1,
          categoryId: {
            _id: '$categoryData._id',
            slug: '$categoryData.slug',
            title: '$categoryData.title',
          },
        },
      },
      {
        $facet: {
          nearYou: geoFilter
            ? [
                { $match: geoFilter },
                { $sort: { createdAt: -1 } },
                { $limit: 10 },
              ]
            : [],
          mostBooked: [
            { $sort: { ratingCount: -1, ratingAvg: -1, createdAt: -1 } },
            { $limit: 10 },
          ],
          recommended: [
            { $sort: { ratingAvg: -1, ratingCount: -1, createdAt: -1 } },
            { $limit: 10 },
          ],
        },
      },
    ];

    const [result] = await Property.aggregate(aggregationPipeline);
    
    const nearYouItems = result.nearYou || [];
    const mostBooked = result.mostBooked || [];
    const recommended = result.recommended || [];

    // Optional favorites for authenticated client
    let favoriteById = null;
    if (req.user && req.userType === USER_TYPES.CLIENT) {
      const allPropertyIds = [
        ...nearYouItems.map(p => p._id),
        ...mostBooked.map(p => p._id),
        ...recommended.map(p => p._id),
      ];

      if (allPropertyIds.length) {
        const states = await ClientPropertyState.find({
          clientId: req.user._id,
          propertyId: { $in: allPropertyIds },
          isFavorite: true,
        })
          .select('propertyId isFavorite')
          .lean();

        favoriteById = new Map(states.map((s) => [String(s.propertyId), Boolean(s.isFavorite)]));
      }
    }

    const data = {
      propertyType: pt,
      categories: categories.map((c) => ({
        id: String(c._id),
        slug: c.slug,
        title: c.title,
        imagePath: c.imagePath || null,
        isStatic: Boolean(c.isStatic),
      })),
      nearYou: nearYouItems.length
        ? nearYouItems.map((p) => toPropertyCard(p, { clientFavoriteByPropertyId: favoriteById, lat, lng }))
        : null,
      mostBooked: mostBooked.map((p) => toPropertyCard(p, { clientFavoriteByPropertyId: favoriteById, lat, lng })),
      recommended: recommended.map((p) => toPropertyCard(p, { clientFavoriteByPropertyId: favoriteById, lat, lng })),
    };

    // Cache the result for non-authenticated users (5 minutes)
    if (!req.user) {
      await cacheService.set(cacheKey, data, 300);
    }

    return ResponseHandler.success(res, data);
  } catch (error) {
    console.error('getClientHome error:', error);
    return ResponseHandler.serverError(res, 'Failed to fetch home data.', error);
  }
};

/**
 * GET /api/client/dashboard/:clientId
 * Retourne les données personnalisées du dashboard client :
 *   - propertyLocation    : propriétés proches (triées par distance, 5/page)
 *   - propertyMostReserved: propriétés les plus réservées (5/page)
 *
 * Query params requis : propertyType, categoryId
 * Query params optionnels : lat, lng, radiusKm (défaut 10), page (défaut 1), listKey, listPage
 */
export const getDashboardClient = async (req, res) => {
  try {
    // Tente d'authentifier depuis le header Authorization, sans bloquer si absent/invalide
    await tryAttachClientFromBearer(req);

    const t = req.t || null;

    const propertyType =
      typeof req.query.propertyType === 'string' ? req.query.propertyType.trim() : '';

    const categoryId =
      typeof req.query.categoryId === 'string' ? req.query.categoryId.trim() : '';

    const lat = parseNumber(req.query.lat);
    const lng = parseNumber(req.query.lng);
    const radiusKm = parseNumber(req.query.radiusKm) ?? 10;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const listPage = Math.max(1, parseInt(req.query.listPage, 10) || 1);
    const listKey = typeof req.query.listKey === 'string' ? req.query.listKey.trim() : null;

    // clientId est optionnel : si non authentifié, recentlyViewed ne sera pas retourné
    const clientId = req.user?._id ?? null;

    const data = await clientService.getDashboardClient({
      propertyType,
      categoryId,
      lat,
      lng,
      radiusKm,
      page,
      listKey,
      listPage,
      clientId,
    });

    // ── Messages contextuels par section ──────────────────────────────────────

    // Propriétés proches (nearYou / propertyLocation)
    let nearYouMessage;
    if (data.propertyLocation === null) {
      // Pas de localisation fournie
      nearYouMessage = t
        ? t('dashboard.client.near_you.no_location')
        : 'Enable your location to see properties near you.';
    } else {
      const nearCount = data.propertyLocation.pagination.totalItems;
      if (nearCount === 0) {
        nearYouMessage = t
          ? t('dashboard.client.near_you.empty')
          : 'No properties available near you right now.';
      } else if (nearCount === 1) {
        nearYouMessage = t
          ? t('dashboard.client.near_you.found_one')
          : '1 property available near you.';
      } else {
        nearYouMessage = t
          ? t('dashboard.client.near_you.found_many', { count: nearCount })
          : `${nearCount} properties available near you.`;
      }
    }

    // Propriétés les plus réservées (mostReserved)
    let mostReservedMessage;
    if (data.propertyMostReserved === null) {
      mostReservedMessage = null;
    } else {
      const mostCount = data.propertyMostReserved.pagination.totalItems;
      if (mostCount === 0) {
        mostReservedMessage = t
          ? t('dashboard.client.most_reserved.empty')
          : 'No properties booked in this category yet.';
      } else if (mostCount === 1) {
        mostReservedMessage = t
          ? t('dashboard.client.most_reserved.found_one')
          : '1 property among the most requested.';
      } else {
        mostReservedMessage = t
          ? t('dashboard.client.most_reserved.found_many', { count: mostCount })
          : `${mostCount} properties among the most requested.`;
      }
    }

    // Consultées récemment (recentlyViewed)
    let recentlyViewedMessage;
    if (data.recentlyViewed === null && listKey === 'recentlyViewed') {
      recentlyViewedMessage = !clientId
        ? (t
          ? t('dashboard.client.recently_viewed.no_auth')
          : 'Log in to see the properties you recently viewed.')
        : (t
          ? t('dashboard.client.recently_viewed.empty')
          : "You haven't viewed any properties recently.");
    } else if (data.recentlyViewed === null) {
      recentlyViewedMessage = !clientId
        ? (t
          ? t('dashboard.client.recently_viewed.no_auth')
          : 'Log in to see the properties you recently viewed.')
        : null;
    } else if (!clientId) {
      // Utilisateur non connecté
      recentlyViewedMessage = t
        ? t('dashboard.client.recently_viewed.no_auth')
        : 'Log in to see the properties you recently viewed.';
    } else if (!data.recentlyViewed || data.recentlyViewed.pagination.totalItems === 0) {
      recentlyViewedMessage = t
        ? t('dashboard.client.recently_viewed.empty')
        : "You haven't viewed any properties recently.";
    } else {
      const recentCount = data.recentlyViewed.pagination.totalItems;
      if (recentCount === 1) {
        recentlyViewedMessage = t
          ? t('dashboard.client.recently_viewed.found_one')
          : 'You viewed 1 property this week.';
      } else {
        recentlyViewedMessage = t
          ? t('dashboard.client.recently_viewed.found_many', { count: recentCount })
          : `You viewed ${recentCount} properties this week.`;
      }
    }

    // Message global de succès
    const successMessage = t
      ? t('dashboard.client.success')
      : 'Dashboard loaded successfully.';

    // ── Réponse enrichie ──────────────────────────────────────────────────────
    return res.status(200).json({
      success: true,
      message: successMessage,
      code: 200,
      errorKey: null,
      errorCode: null,
      data: {
        ...data,
        messages: {
          nearYou: nearYouMessage,
          mostReserved: mostReservedMessage,
          recentlyViewed: recentlyViewedMessage,
        },
      },
      errors: null,
      meta: { timestamp: new Date().toISOString() },
    });

  } catch (error) {
    if (error?.code === 'VALIDATION_ERROR') {
      const msg = error.i18nKey ? req.t(error.i18nKey) : error.message;
      return ResponseHandler.validationError(res, msg);
    }
    return ResponseHandler.serverError(res, req.t('dashboard.client.failed'), error);
  }
};
