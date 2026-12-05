// services/clientService.js
import mongoose from 'mongoose';
import Property from '../models/Property.js';
import { PROPERTY_TYPES, PROPERTY_STATUS } from '../utils/enums.js';

const PAGE_SIZE = 5;
const DEFAULT_RADIUS_KM = 10;
const HISTORY_DAYS = 7;
const DASHBOARD_LIST_KEYS = Object.freeze({
    PROPERTY_LOCATION: 'propertyLocation',
    PROPERTY_MOST_RESERVED: 'propertyMostReserved',
    RECENTLY_VIEWED: 'recentlyViewed',
});
const DASHBOARD_LIST_KEY_VALUES = Object.values(DASHBOARD_LIST_KEYS);

/**
 * Mappe une propriété brute vers le DTO PropertyCard du dashboard client.
 * @param {Object} p - Document propriété (lean)
 * @returns {{ _id, img, title, price, billingUnit }}
 */
const toPropertyCardDto = (p) => ({
    _id: String(p._id),
    img: Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null,
    title: p.title,
    price: p.price,
    billingUnit: p.billingUnit,
});

/**
 * Construit l'objet de pagination standard.
 * @param {number} total    - Nombre total de documents correspondants
 * @param {number} page     - Page courante (1-based)
 * @param {number} pageSize - Taille de page
 */
const buildPagination = (total, page, pageSize) => ({
    currentPage: page,
    pageSize,
    totalItems: total,
    totalPages: Math.ceil(total / pageSize),
    hasNextPage: page * pageSize < total,
    hasPrevPage: page > 1,
    nextPage: page * pageSize < total ? page + 1 : null,
    remainingItems: Math.max(0, total - page * pageSize),
    isEndReached: page * pageSize >= total,
});

class ClientService {
    /**
     * Retourne les données du dashboard client :
     *  - propertyLocation     : propriétés proches triées par distance (paginées 5/page)
     *  - propertyMostReserved : propriétés les plus réservées (paginées 5/page)
     *  - recentlyViewed       : propriétés consultées dans les 7 derniers jours (paginées 5/page)
     *
     * @param {Object} params
     * @param {string}               params.propertyType  - Type de propriété (enum)
     * @param {string}               params.categoryId    - ObjectId de la catégorie
     * @param {number|null}          params.lat           - Latitude client (optionnelle)
     * @param {number|null}          params.lng           - Longitude client (optionnelle)
     * @param {number}               params.radiusKm      - Rayon de recherche en km (défaut: 10)
     * @param {number}               params.page          - Numéro de page (défaut: 1)
     * @param {string|null}          params.listKey       - Liste à paginer seule (propertyLocation|propertyMostReserved|recentlyViewed)
     * @param {number}               params.listPage      - Numéro de page spécifique à listKey
     * @param {string|ObjectId|null} params.clientId      - ID du client connecté (optionnel)
     *
     * @throws {{ code: string, message: string }} En cas de paramètres invalides
     */
    async getDashboardClient({
        propertyType,
        categoryId,
        lat = null,
        lng = null,
        radiusKm = DEFAULT_RADIUS_KM,
        page = 1,
        listKey = null,
        listPage = 1,
        clientId = null,
    }) {
        // ── Validation ────────────────────────────────────────────────────────
        if (!propertyType || !Object.values(PROPERTY_TYPES).includes(propertyType)) {
            throw { code: 'VALIDATION_ERROR', i18nKey: 'dashboard.client.invalid_property_type', message: 'Invalid propertyType.' };
        }

        if (!categoryId || !mongoose.isValidObjectId(categoryId)) {
            throw { code: 'VALIDATION_ERROR', i18nKey: 'dashboard.client.invalid_category', message: 'Invalid categoryId.' };
        }

        const safePage = Math.max(1, Math.floor(Number(page)) || 1);
        const safeListPage = Math.max(1, Math.floor(Number(listPage)) || 1);
        const safeRadius = Math.max(0, Number(radiusKm) || DEFAULT_RADIUS_KM);
        const normalizedListKey = typeof listKey === 'string' && listKey.trim().length ? listKey.trim() : null;

        if (normalizedListKey && !DASHBOARD_LIST_KEY_VALUES.includes(normalizedListKey)) {
            throw {
                code: 'VALIDATION_ERROR',
                message: `Invalid listKey. Allowed values: ${DASHBOARD_LIST_KEY_VALUES.join(', ')}`,
            };
        }

        const shouldLoad = (key) => !normalizedListKey || normalizedListKey === key;
        const pageFor = (key) => (normalizedListKey === key ? safeListPage : safePage);
        const skipFor = (key) => (pageFor(key) - 1) * PAGE_SIZE;

        // ── Filtre de base ────────────────────────────────────────────────────
        const baseFilter = {
            status: PROPERTY_STATUS.PUBLISHED,
            propertyType,
            categoryId: new mongoose.Types.ObjectId(categoryId),
        };

        // Champs communs à sélectionner
        const projection = '_id title price billingUnit images';

        // ── propertyLocation (géo, optionnel) ─────────────────────────────────
        let propertyLocation = null;

        const geoEnabled = lat != null && lng != null && safeRadius > 0;
        if (shouldLoad(DASHBOARD_LIST_KEYS.PROPERTY_LOCATION) && geoEnabled) {
            const locationPage = pageFor(DASHBOARD_LIST_KEYS.PROPERTY_LOCATION);
            const locationSkip = skipFor(DASHBOARD_LIST_KEYS.PROPERTY_LOCATION);
            const geoFilter = {
                ...baseFilter,
                location: {
                    $nearSphere: {
                        $geometry: { type: 'Point', coordinates: [lng, lat] },
                        $maxDistance: safeRadius * 1000, // km → mètres
                    },
                },
            };

            // $nearSphere ne supporte pas countDocuments avec le filtre géo directement,
            // on utilise find sans limit pour compter.
            const [geoItems, geoTotal] = await Promise.all([
                Property.find(geoFilter)
                    .select(projection)
                    .skip(locationSkip)
                    .limit(PAGE_SIZE)
                    .lean(),
                Property.countDocuments({
                    ...baseFilter,
                    location: {
                        $geoWithin: {
                            $centerSphere: [[lng, lat], safeRadius / 6378.1],
                        },
                    },
                }),
            ]);

            propertyLocation = {
                items: geoItems.map(toPropertyCardDto),
                pagination: buildPagination(geoTotal, locationPage, PAGE_SIZE),
            };
        }

        // ── propertyMostReserved ──────────────────────────────────────────────
        // Trier par nombre de personnes distinctes ayant réservé (taille de reservedBy[])
        let propertyMostReserved = null;
        if (shouldLoad(DASHBOARD_LIST_KEYS.PROPERTY_MOST_RESERVED)) {
            const mostReservedPage = pageFor(DASHBOARD_LIST_KEYS.PROPERTY_MOST_RESERVED);
            const mostReservedSkip = skipFor(DASHBOARD_LIST_KEYS.PROPERTY_MOST_RESERVED);
            const mostReservedPipeline = [
                { $match: baseFilter },
                {
                    $addFields: {
                        reservedByCount: { $size: { $ifNull: ['$reservedBy', []] } },
                    },
                },
                { $sort: { reservedByCount: -1, ratingAvg: -1, createdAt: -1 } },
                {
                    $facet: {
                        items: [
                            { $skip: mostReservedSkip },
                            { $limit: PAGE_SIZE },
                            { $project: { _id: 1, title: 1, price: 1, billingUnit: 1, images: 1 } },
                        ],
                        totalCount: [{ $count: 'count' }],
                    },
                },
            ];

            const [mostReservedResult] = await Property.aggregate(mostReservedPipeline);
            const mostReservedItems = mostReservedResult?.items ?? [];
            const mostReservedTotal = mostReservedResult?.totalCount?.[0]?.count ?? 0;

            propertyMostReserved = {
                items: mostReservedItems.map(toPropertyCardDto),
                pagination: buildPagination(mostReservedTotal, mostReservedPage, PAGE_SIZE),
            };
        }

        // ── recentlyViewed (7 derniers jours, dédupliqué, paginé) ─────────────
        let recentlyViewed = null;

        if (shouldLoad(DASHBOARD_LIST_KEYS.RECENTLY_VIEWED) && clientId && mongoose.isValidObjectId(clientId)) {
            const ClientAccount = (await import('../models/ClientAccount.js')).default;
            const recentPage = pageFor(DASHBOARD_LIST_KEYS.RECENTLY_VIEWED);
            const recentSkip = skipFor(DASHBOARD_LIST_KEYS.RECENTLY_VIEWED);

            const since = new Date();
            since.setDate(since.getDate() - HISTORY_DAYS);

            // Récupérer uniquement l'historique dans la fenêtre de 7 jours
            const account = await ClientAccount.findById(clientId)
                .select('+propertyViewHistory')
                .lean();

            const rawHistory = (account?.propertyViewHistory ?? [])
                .filter((entry) => entry.viewedAt >= since);

            // Dédupliquer : garder la visite la plus récente par propertyId
            // (l'array est déjà trié plus récent en tête grâce au $sort du $push)
            const seenIds = new Set();
            const dedupedHistory = [];
            for (const entry of rawHistory) {
                const idStr = String(entry.propertyId);
                if (!seenIds.has(idStr)) {
                    seenIds.add(idStr);
                    dedupedHistory.push(entry);
                }
            }

            const totalRecent = dedupedHistory.length;

            if (totalRecent > 0) {
                // Paginer sur la liste dédupliquée
                const pageSlice = dedupedHistory.slice(recentSkip, recentSkip + PAGE_SIZE);
                const propertyIds = pageSlice.map((e) => e.propertyId);

                // Hydrater avec les données Property (filtre published uniquement)
                const properties = await Property.find({
                    _id: { $in: propertyIds },
                    status: PROPERTY_STATUS.PUBLISHED,
                })
                    .select(projection)
                    .lean();

                // Conserver l'ordre de l'historique (le plus récent d'abord)
                const byId = new Map(properties.map((p) => [String(p._id), p]));
                const orderedItems = propertyIds
                    .map((id) => byId.get(String(id)))
                    .filter(Boolean);

                recentlyViewed = {
                    items: orderedItems.map(toPropertyCardDto),
                    pagination: buildPagination(totalRecent, recentPage, PAGE_SIZE),
                };
            }
        }

        // ── Retour DTO ─────────────────────────────────────────────────────────
        return {
            propertyType,
            categoryId,
            listKey: normalizedListKey,
            propertyLocation,
            propertyMostReserved,
            recentlyViewed,
        };
    }
}

export default new ClientService();
