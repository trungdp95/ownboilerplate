import { DEFAULT_LOCALE, normalizeLocale } from '../../../core/config/i18n.js';

// No DB lookup: clients send their immediately-selected locale in a header.
export function languageMiddleware(req, _res, next) {
  req.language = normalizeLocale(req.query?.lang)
    || normalizeLocale(req.headers['x-app-language'])
    || normalizeLocale(req.headers['accept-language'])
    || DEFAULT_LOCALE;
  next();
}
