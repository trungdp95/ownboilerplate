import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from '../../../shared/helpers/errors.js';
import * as model from '../models/profileModel.js';

function normalizePhone(value) {
  if (value === null || value === '') return null;
  const digits = String(value).replace(/\D/g, '');
  if (digits.length < 9 || digits.length > 15) throw new BadRequestError('Invalid phone number.');
  return digits;
}

export async function getOwnProfile(userId) {
  const profile = await model.fetchPrivateProfile(userId);
  if (!profile) throw new NotFoundError('Profile not found.');
  return profile;
}

export async function getPublicProfile(identifier) {
  const userId = await model.resolveUser(identifier);
  if (!userId) throw new NotFoundError('Profile not found.');
  const profile = await model.fetchPublicProfile(userId);
  if (!profile) throw new NotFoundError('Profile not found.');
  return profile;
}

export async function editProfile(userId, input) {
  const fields = {};
  if (input.full_name !== undefined) {
    const name = String(input.full_name).trim();
    if (!name || name.length > 80) throw new BadRequestError('full_name must contain 1–80 characters.');
    fields.full_name = name;
  }
  if (input.bio !== undefined) {
    if (input.bio !== null && typeof input.bio !== 'string') throw new BadRequestError('bio must be a string or null.');
    if (input.bio?.length > 500) throw new BadRequestError('bio must not exceed 500 characters.');
    fields.bio = input.bio?.trim() || null;
  }
  if (input.avatar_url !== undefined) {
    if (input.avatar_url !== null && typeof input.avatar_url !== 'string') throw new BadRequestError('avatar_url must be a string or null.');
    const avatarUrl = input.avatar_url?.trim() || null;
    if (avatarUrl) {
      if (avatarUrl.length > 2048) throw new BadRequestError('avatar_url is too long.');
      try {
        const parsed = new URL(avatarUrl);
        if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error();
      } catch { throw new BadRequestError('avatar_url must be an HTTP(S) URL.'); }
    }
    fields.avatar_url = avatarUrl;
  }
  if (input.extra !== undefined) {
    if (input.extra === null || typeof input.extra !== 'object' || Array.isArray(input.extra)) {
      throw new BadRequestError('extra must be an object.');
    }
    if (Buffer.byteLength(JSON.stringify(input.extra), 'utf8') > 16_384) {
      throw new BadRequestError('extra must not exceed 16 KB.');
    }
    fields.extra = input.extra;
  }
  const phoneUpdate = input.phone === undefined
    ? { provided: false }
    : { provided: true, value: normalizePhone(input.phone) };
  const profile = await model.updateProfile(userId, fields, phoneUpdate);
  if (!profile) throw new NotFoundError('Profile not found.');
  return profile;
}

async function verifyPassword(userId, password) {
  if (typeof password !== 'string' || !password) throw new BadRequestError('Current password is required.');
  const hash = await model.fetchPasswordHash(userId);
  if (!hash || !(await bcrypt.compare(password, hash))) throw new UnauthorizedError('Current password is incorrect.');
}

async function revokeCurrentSession(userId, session) {
  if (!session?.jti || !session?.exp) return;
  await model.revokeCurrentAccessToken(userId, session.jti, new Date(session.exp * 1000));
}

export async function changePassword(userId, currentPassword, newPassword, session) {
  await verifyPassword(userId, currentPassword);
  if (typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    throw new BadRequestError('New password must contain 8–128 characters.');
  }
  if (currentPassword === newPassword) throw new BadRequestError('New password must be different.');
  await model.changePassword(userId, await bcrypt.hash(newPassword, 12));
  await revokeCurrentSession(userId, session);
}

export async function changeEmail(userId, password, rawEmail, session) {
  await verifyPassword(userId, password);
  const email = typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) {
    throw new BadRequestError('Invalid email address.');
  }
  const currentProfile = await model.fetchPrivateProfile(userId);
  if (!currentProfile) throw new NotFoundError('Profile not found.');
  if (currentProfile.email.toLowerCase() === email) {
    throw new BadRequestError('New email must be different.');
  }
  if (await model.emailExists(email, userId)) throw new ConflictError('Email is already in use.');
  const verificationToken = crypto.randomBytes(32).toString('hex');
  await model.changeEmail(userId, email, verificationToken);
  await revokeCurrentSession(userId, session);
  return {
    email,
    verification_required: true,
    ...(process.env.NODE_ENV !== 'production' ? { verification_token: verificationToken } : {}),
  };
}

export async function deactivate(userId, password, session) {
  await verifyPassword(userId, password);
  await model.deactivateAccount(userId);
  await revokeCurrentSession(userId, session);
}
