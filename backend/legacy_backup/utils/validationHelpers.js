import { isValidCameroonPhone } from './phoneNormalizer.js';

export const EMAIL_REGEX = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/;

/**
 * Construit la liste des champs manquants et les erreurs associées.
 * @param {Object} fields - { fieldName: value }
 * @returns {{ missingFields: string[], fieldErrors: Array }}
 */
export const buildMissingFieldErrors = (fields) => {
  const missingFields = Object.entries(fields)
    .filter(([, v]) => v === undefined || v === null || v === '')
    .map(([k]) => k);

  const fieldErrors = missingFields.map((field) => ({
    field,
    code: 'REQUIRED',
    message: 'required',
  }));

  return { missingFields, fieldErrors };
};

/**
 * Valide le format email.
 * @returns {string|null} clé i18n d'erreur ou null si valide
 */
export const validateEmailFormat = (email) => {
  if (!EMAIL_REGEX.test(email)) return 'auth.register.invalid_email';
  return null;
};

/**
 * Valide le mot de passe (longueur, espaces).
 * @returns {string|null} clé i18n d'erreur ou null si valide
 */
export const validatePasswordFormat = (password) => {
  if (typeof password !== 'string' || password.length < 8) return 'auth.reset.password_too_short';
  if (/\s/.test(password)) return 'auth.reset.password_no_space';
  return null;
};

/**
 * Valide le format du numéro de téléphone (format Cameroun).
 * @returns {string|null} clé i18n d'erreur ou null si valide
 */
export const validatePhoneNumber = (phone) => {
  if (!phone) return 'auth.register.phone_required';
  if (!isValidCameroonPhone(phone)) return 'auth.register.phone_invalid';
  return null;
};

/**
 * Utilitaires de lecture/normalisation de corps de requête.
 */
export const safeTrim = (v) => (typeof v === 'string' ? v.trim() : '');

export const readBodyValue = (body, keys) => {
  if (!body || typeof body !== 'object') return undefined;
  for (const key of keys) {
    if (body[key] !== undefined && body[key] !== null) return body[key];
  }
  return undefined;
};

export const parseNumberOrNull = (v) => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return isNaN(n) ? null : n;
};

export const normalizeIncomingBody = (rawBody) => {
  if (!rawBody) return {};

  if (typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (!trimmed) return {};
    try {
      const parsed = JSON.parse(trimmed);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  if (typeof rawBody === 'object') {
    if (rawBody.data && typeof rawBody.data === 'object') return rawBody.data;
    if (rawBody.payload && typeof rawBody.payload === 'object') return rawBody.payload;
    if (rawBody.body && typeof rawBody.body === 'object') return rawBody.body;

    const keys = Object.keys(rawBody);
    if (keys.length === 1) {
      const firstKey = keys[0];
      const firstValue = rawBody[firstKey];
      if (
        typeof firstKey === 'string' &&
        (firstKey.trim().startsWith('{') || firstKey.trim().startsWith('[')) &&
        (firstValue === '' || firstValue === null || firstValue === undefined)
      ) {
        try {
          const parsed = JSON.parse(firstKey);
          return parsed && typeof parsed === 'object' ? parsed : rawBody;
        } catch {
          return rawBody;
        }
      }
    }

    return rawBody;
  }

  return {};
};
