// config/activity.js — Single source of truth cho activity tracking.
// Khi bóc sang app: mở rộng 2 mảng này bằng entity/action riêng của app
// (vd 'property', 'listing' + 'inquiry'). Core chỉ giữ tập generic.

export const ACTIVITY_ENTITIES = ['user', 'post', 'comment', 'organization'];

export const ACTIVITY_ACTIONS = ['view', 'like', 'save', 'share', 'click'];

export function isValidEntity(type) {
  return ACTIVITY_ENTITIES.includes(type);
}

export function isValidAction(action) {
  return ACTIVITY_ACTIONS.includes(action);
}
