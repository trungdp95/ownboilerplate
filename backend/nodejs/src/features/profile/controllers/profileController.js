import * as profileService from '../services/profileService.js';

export async function getMe(req, res, next) {
  try { return res.json({ profile: await profileService.getOwnProfile(req.user.id) }); }
  catch (error) { return next(error); }
}

export async function updateMe(req, res, next) {
  try { return res.json({ profile: await profileService.editProfile(req.user.id, req.body) }); }
  catch (error) { return next(error); }
}

export async function getPublicProfile(req, res, next) {
  try { return res.json({ profile: await profileService.getPublicProfile(req.params.identifier) }); }
  catch (error) { return next(error); }
}

export async function changePassword(req, res, next) {
  try {
    await profileService.changePassword(req.user.id, req.body.current_password, req.body.new_password, req.user);
    return res.json({ message: 'Password changed. Please sign in again.' });
  } catch (error) { return next(error); }
}

export async function changeEmail(req, res, next) {
  try {
    return res.json(await profileService.changeEmail(req.user.id, req.body.password, req.body.email, req.user));
  } catch (error) { return next(error); }
}

export async function deactivateAccount(req, res, next) {
  try {
    await profileService.deactivate(req.user.id, req.body.password, req.user);
    return res.json({ message: 'Account deactivated.' });
  } catch (error) { return next(error); }
}
