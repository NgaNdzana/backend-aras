/**
 * propertyHelpers.js
 * Auth helpers + geo filter builder for property endpoints.
 * Gardés séparément des formatters purs pour rendre les dépendances explicites.
 */
import jwt from 'jsonwebtoken';
import ResponseHandler from './responseHandler.js';
import { USER_TYPES } from './enums.js';
import config from '../config/index.js';

/**
 * Tente d'attacher req.user depuis le Bearer token sans bloquer la requête.
 * Utile sur les endpoints publics qui veulent personnaliser la réponse si le client est connecté.
 */
export const tryAttachClientFromBearer = async (req) => {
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
    // token invalide/expiré sur endpoint public — on ignore silencieusement
  }
};

/** Retourne l'_id du client si authentifié, sinon null. */
export const getOptionalClientId = (req) => {
  if (req.user && req.userType === USER_TYPES.CLIENT) return req.user._id;
  return null;
};

/**
 * Renvoie une réponse 401 si le client n'est pas authentifié.
 * Retourne null si l'accès est autorisé (pour permettre le pattern `const authErr = authOr401(); if (authErr) return authErr`).
 */
export const authOr401 = (req, res) => {
  if (!req.user || req.userType !== USER_TYPES.CLIENT) {
    return ResponseHandler.unauthorized(
      res,
      req.t ? req.t('auth.middleware.missing_token') : 'Not authorized. Please login to access this resource.'
    );
  }
  return null;
};

/**
 * Construit le filtre MongoDB de géolocalisation depuis les query params.
 * - radius mode: ?lat=&lng=&radiusKm=
 * - bounds mode: ?neLat=&neLng=&swLat=&swLng=
 * Retourne { filter } ou { error: string }.
 */
export const buildGeoFilter = (req) => {
  const { lat, lng, radiusKm, neLat, neLng, swLat, swLng } = req.query;

  if (lat != null && lng != null && radiusKm != null) {
    const latN = Number(lat);
    const lngN = Number(lng);
    const radiusKmN = Number(radiusKm);

    if (!Number.isFinite(latN) || !Number.isFinite(lngN) || !Number.isFinite(radiusKmN) || radiusKmN <= 0) {
      return { error: 'Invalid geo radius params' };
    }
    return {
      filter: { location: { $geoWithin: { $centerSphere: [[lngN, latN], radiusKmN / 6378.1] } } },
    };
  }

  if (neLat != null && neLng != null && swLat != null && swLng != null) {
    const neLatN = Number(neLat);
    const neLngN = Number(neLng);
    const swLatN = Number(swLat);
    const swLngN = Number(swLng);

    if (!Number.isFinite(neLatN) || !Number.isFinite(neLngN) || !Number.isFinite(swLatN) || !Number.isFinite(swLngN)) {
      return { error: 'Invalid geo bounds params' };
    }
    return {
      filter: { location: { $geoWithin: { $box: [[swLngN, swLatN], [neLngN, neLatN]] } } },
    };
  }

  return { filter: {} };
};
