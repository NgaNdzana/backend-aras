/**
 * i18n/index.js
 * Point d'entrée du système de traduction.
 * Importe les dictionnaires fr/en et expose createTranslator().
 */
import fr from './fr.js';
import en from './en.js';

const dictionaries = { fr, en };

const normalizeLocale = (acceptLanguage) => {
  if (!acceptLanguage || typeof acceptLanguage !== 'string') return 'fr';
  const lower = acceptLanguage.toLowerCase();
  if (lower.startsWith('en')) return 'en';
  if (lower.startsWith('fr')) return 'fr';
  return 'fr';
};

const interpolate = (template, params) => {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => {
    const v = params[k];
    return v === undefined || v === null ? '' : String(v);
  });
};

export const createTranslator = (acceptLanguage) => {
  const locale = normalizeLocale(acceptLanguage);
  return {
    locale,
    t: (key, params = undefined, fallback = undefined) => {
      const dict = dictionaries[locale] || dictionaries.fr;
      const template = dict[key] || fallback || key;
      return interpolate(template, params);
    },
  };
};
