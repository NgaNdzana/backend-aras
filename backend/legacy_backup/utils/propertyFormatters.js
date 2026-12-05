/**
 * propertyFormatters.js
 * Fonctions pures de mise en forme pour les données de propriétés.
 * Aucune dépendance Express / DB — impur testable unitairement.
 */

export const readNumber = (...values) => {
  for (const value of values) {
    if (value === null || value === undefined || value === '') continue;
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
};

export const readText = (...values) => {
  for (const value of values) {
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (trimmed) return trimmed;
  }
  return null;
};

export const normalizeStarDistribution = (distribution) => {
  const source = distribution && typeof distribution === 'object' ? distribution : {};
  return [1, 2, 3, 4, 5].map((star) => ({
    stars: star,
    count: readNumber(source[star], source[String(star)], source[`${star}Stars`], source[`star${star}`]) ?? 0,
  }));
};

export const normalizeReviewComment = (comment, index) => {
  const current = comment && typeof comment === 'object' ? comment : {};
  const author = current.author && typeof current.author === 'object' ? current.author : {};
  return {
    id: readText(current.id, current._id) || `review-${index + 1}`,
    author: {
      name: readText(author.name, current.authorName),
      profilePhoto: readText(author.profilePhoto, author.photo, current.authorPhoto, current.userPhoto, current.profilePhoto),
      city: readText(author.city, current.authorCity, current.userCity, current.city),
    },
    stars: readNumber(current.stars, current.rating, current.overallRating) ?? 0,
    publishedAt: current.publishedAt || current.createdAt || current.date || null,
    stayDuration: {
      value: readNumber(current.stayDurationValue, current.stayDuration, current.durationValue),
      unit: readText(current.stayDurationUnit, current.durationUnit, current.stayUnit),
      label: readText(current.stayDurationLabel, current.durationLabel),
    },
    content: readText(current.content, current.comment, current.text, current.message),
  };
};

export const buildPropertyReviewsDetails = (property, { page = 1, limit = 5, sort = 'recent' } = {}) => {
  const details = property?.details && typeof property.details === 'object' ? property.details : {};
  const reviewSummary = details.reviewSummary && typeof details.reviewSummary === 'object' ? details.reviewSummary : {};
  const rawComments = Array.isArray(details.reviewComments)
    ? details.reviewComments
    : Array.isArray(details.comments) ? details.comments : [];

  const comments = rawComments.map((comment, index) => normalizeReviewComment(comment, index));
  const effectiveSort = sort === 'top_rated' ? 'top_rated' : 'recent';

  const sortedComments = [...comments].sort((a, b) => {
    if (effectiveSort === 'top_rated') {
      const byStars = (b.stars ?? 0) - (a.stars ?? 0);
      if (byStars !== 0) return byStars;
    }
    const aTime = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const bTime = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return bTime - aTime;
  });

  const totalItems = sortedComments.length;
  const totalPages = Math.ceil(totalItems / limit) || 0;
  const start = (page - 1) * limit;
  const items = sortedComments.slice(start, start + limit);

  const averageOverall = readNumber(
    reviewSummary.averageOverall, reviewSummary.overallAverage,
    details.averageOverallRating, details.reviewAverage, property.ratingAvg
  ) ?? 0;
  const averageLocation = readNumber(reviewSummary.locationAverage, reviewSummary.averageLocation, details.locationRatingAvg, details.locationAverage);
  const averageCommunication = readNumber(reviewSummary.communicationAverage, reviewSummary.averageCommunication, details.communicationRatingAvg, details.communicationAverage);

  return {
    propertyId: String(property._id),
    title: property.title || null,
    ratings: {
      averageOverall,
      averageLocation,
      averageCommunication,
      totalComments: readNumber(reviewSummary.totalComments, reviewSummary.commentsCount, details.commentsCount, details.reviewCount, property.ratingCount, totalItems) ?? totalItems,
      globalEvaluation: normalizeStarDistribution(reviewSummary.starDistribution || details.starDistribution),
    },
    comments: {
      sort: effectiveSort,
      items,
      pagination: { currentPage: page, pageSize: limit, totalItems, totalPages, hasNextPage: page < totalPages, hasPrevPage: page > 1 },
    },
  };
};

export const buildPropertyShortDetails = (property, host, isFavorite = null) => {
  const details = property?.details && typeof property.details === 'object' ? property.details : {};
  const images = Array.isArray(property.images) ? property.images.filter(Boolean) : [];
  const coordinates = Array.isArray(property?.location?.coordinates) ? property.location.coordinates : [];
  const [lng, lat] = coordinates.length === 2 ? coordinates : [null, null];

  const bedrooms = readNumber(details.bedrooms, details.bedroomCount, details.rooms, details.roomCount);
  const beds = readNumber(details.beds, details.bedCount);
  const bathrooms = readNumber(details.bathrooms, details.bathroomCount);
  const propertyAgeYears = Math.max(
    0,
    Math.floor((Date.now() - new Date(property.createdAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
  );

  const paymentPeriodValue = readNumber(details.minAdvancePeriods, details.advancePeriods, details.minMonths, details.advanceCount);
  const paymentPeriodUnit = readText(details.advancePeriodUnit, details.paymentPeriodUnit, paymentPeriodValue != null ? property.billingUnit : null);

  const hasImages = images.length > 0;
  const hasHost = Boolean(host);
  const hasHostPhoto = Boolean(host?.profileImage);
  const hasCoordinates = lng != null && lat != null;
  const hasEntryTerms = readNumber(property.price, details.fees, details.deposit, paymentPeriodValue) != null;

  const warnings = [];
  if (!hasImages) warnings.push('images_unavailable');
  if (!hasHost) warnings.push('host_unavailable');
  if (hasHost && !hasHostPhoto) warnings.push('host_photo_unavailable');
  if (!hasCoordinates) warnings.push('coordinates_unavailable');
  if (!hasEntryTerms) warnings.push('entry_terms_incomplete');

  return {
    id: String(property._id),
    title: property.title,
    shortDescription: readText(details.shortDescription, property.description),
    images,
    location: {
      addressText: property.addressText || null,
      city: property.city || null,
      zone: property.zone || null,
      locationDescription: readText(details.locationDescription),
      coordinates: hasCoordinates ? { lng, lat } : null,
    },
    propertyDetails: {
      bedrooms, beds, bathrooms,
      rooms: readNumber(details.rooms, details.roomCount),
      surface: readNumber(details.surface, details.surfaceM2),
    },
    ratings: {
      average: readNumber(property.ratingAvg) ?? 0,
      commentsCount: readNumber(details.commentsCount, details.reviewCount, property.ratingCount) ?? 0,
    },
    host: host ? { id: String(host._id), name: host.name || null, photo: host.profileImage || null } : null,
    propertyAgeYears,
    entryTerms: {
      fees: { rent: readNumber(property.price), additionalFees: readNumber(details.fees), deposit: readNumber(details.deposit) },
      paymentPeriod: { unit: paymentPeriodUnit, value: paymentPeriodValue },
      upfrontPayment: { unit: paymentPeriodUnit, value: paymentPeriodValue },
    },
    visitFee: readNumber(property.visitFee) ?? 0,
    billingUnit: property.billingUnit || null,
    bookingFlow: property.bookingFlow || null,
    category: property.categoryId ? {
      id: String(property.categoryId._id || property.categoryId),
      slug: property.categoryId.slug || null,
      title: property.categoryId.title || null,
    } : null,
    resourceAvailability: { hasImages, hasHost, hasHostPhoto, hasCoordinates, hasEntryTerms },
    warnings,
    isFavorite,
  };
};

export const parsePositiveInt = (value, defaultValue, { min = 1, max = 50 } = {}) => {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return defaultValue;
  return Math.max(min, Math.min(max, n));
};

export const parseBool = (value) => {
  if (value === true || value === 'true' || value === 1 || value === '1') return true;
  return false;
};
