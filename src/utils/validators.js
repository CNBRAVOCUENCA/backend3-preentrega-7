import mongoose from 'mongoose';
import { InvalidIdError } from '../errors/index.js';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const assertValidId = (id, entity) => {
  if (!mongoose.isValidObjectId(id)) throw new InvalidIdError(entity, id);
};

export const pickFields = (body = {}, fields) =>
  Object.fromEntries(Object.entries(body ?? {}).filter(([k]) => fields.includes(k)));
