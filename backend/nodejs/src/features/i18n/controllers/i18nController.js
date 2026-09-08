import * as i18n from '../services/i18nService.js';

export function listLanguages(req, res) {
  return res.json(i18n.getLanguages(req.language));
}

export function getCatalog(req, res) {
  res.set('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
  return res.json(i18n.getCatalog(req.params.locale || req.language));
}

export async function getUserLanguage(req, res, next) {
  try { return res.json({ language: await i18n.getPreference(req.user.id) }); }
  catch (error) { return next(error); }
}

export async function setUserLanguage(req, res, next) {
  try {
    const language = await i18n.setPreference(req.user.id, req.body.language);
    return res.json({ language, message: i18n.translate('success.updated', language) });
  } catch (error) { return next(error); }
}
