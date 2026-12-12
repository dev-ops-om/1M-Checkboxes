import { redis } from '../../common/config/redis.js';
import { env } from '../../common/config/env.js';
import ApiError from '../../common/utils/ApiError.js';

const BITMAP_KEY = 'cb:bitmap';
const MAX_LIMIT = 1000;

export function validateIndex(index) {
  if (!Number.isInteger(index) || index < 0 || index >= env.totalCheckboxes) {
    throw ApiError.badRequest(`Index must be an integer between 0 and ${env.totalCheckboxes - 1}`);
  }
}

export async function getCheckboxSlice(start = 0, limit = 500) {
  const safeStart = Math.max(0, Number(start) || 0);
  const safeLimit = Math.min(MAX_LIMIT, Math.max(1, Number(limit) || 500));
  const end = Math.min(env.totalCheckboxes - 1, safeStart + safeLimit - 1);

  if (safeStart >= env.totalCheckboxes) {
    return { start: safeStart, limit: 0, total: env.totalCheckboxes, states: [] };
  }

  const startByte = Math.floor(safeStart / 8);
  const endByte = Math.floor(end / 8);

 
  const buffer = await redis.getrangeBuffer(BITMAP_KEY, startByte, endByte);

  const states = [];
  for (let i = safeStart; i <= end; i++) {
    const byteOffset = Math.floor(i / 8) - startByte;
    const byte = buffer[byteOffset] || 0;
    const bit = (byte >> (7 - (i % 8))) & 1;
    states.push(bit === 1);
  }

  return {
    start: safeStart,
    limit: states.length,
    total: env.totalCheckboxes,
    states,
  };
}

export async function setCheckboxState(index, checked) {
  validateIndex(index);
  if (typeof checked !== 'boolean') {
    throw ApiError.badRequest('checked must be a boolean');
  }

  const bit = checked ? 1 : 0;
  await redis.setbit(BITMAP_KEY, index, bit);
  return { index, checked };
}

export async function getCheckboxStats() {
  const checkedCount = await redis.bitcount(BITMAP_KEY);
  return {
    total: env.totalCheckboxes,
    checkedCount,
  };
}