import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, normalizeLocale } from '../../../core/config/i18n.js';
import { BadRequestError, NotFoundError } from '../../../shared/helpers/errors.js';
import { fetchUserLanguage, updateUserLanguage } from '../models/languagePreferenceModel.js';

const localeDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'locales');
const catalogs = Object.fromEntries(SUPPORTED_LOCALES.map((locale) => {
  const filename = path.join(localeDirectory, `${locale}.json`);
  if (!fs.existsSync(filename)) throw new Error(`Missing i18n catalog: ${filename}`);
  return [locale, Object.freeze(JSON.parse(fs.readFileSync(filename, 'utf8')))];
}));

export const resolveLocale = (value) => normalizeLocale(value) || DEFAULT_LOCALE;
export const getLanguages = (current) => ({ supported: SUPPORTED_LOCALES, current: resolveLocale(current) });

export function getCatalog(locale) {
  const language = resolveLocale(locale);
  const translations = catalogs[language];
  return { language, translations, count: Object.keys(translations).length };
}

export function translate(key, locale, params = {}) {
  const language = resolveLocale(locale);
  const template = catalogs[language]?.[key] ?? catalogs[DEFAULT_LOCALE]?.[key] ?? key;
  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)), template
  );
}

export async function getPreference(userId) {
  return resolveLocale(await fetchUserLanguage(userId));
}

export async function setPreference(userId, locale) {
  const language = normalizeLocale(locale);
  if (!language) throw new BadRequestError('Unsupported language.');
  const saved = await updateUserLanguage(userId, language);
  if (!saved) throw new NotFoundError('User profile not found.');
  return saved;
}
