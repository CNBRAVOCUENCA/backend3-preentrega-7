import mongoose from 'mongoose';
import { userRepository } from '../repositories/user.repository.js';
import { USER_ROLES, HTTP_STATUS } from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EDITABLE_FIELDS = ['first_name', 'last_name', 'email', 'phone', 'role'];
const pick = (body = {}) => Object.fromEntries(Object.entries(body).filter(([k]) => EDITABLE_FIELDS.includes(k)));

const validate = (data, { partial }) => {
  for (const field of ['first_name', 'last_name', 'email']) {
    if ((!partial || field in data) && (!data[field] || !String(data[field]).trim())) {
      throw new HttpError(HTTP_STATUS.BAD_REQUEST, `${field} es obligatorio`);
    }
  }
  if ('email' in data) {
    data.email = String(data.email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(data.email)) throw new HttpError(HTTP_STATUS.BAD_REQUEST, 'El email no tiene un formato válido');
  }
  if ('role' in data && !Object.values(USER_ROLES).includes(data.role)) {
    throw new HttpError(HTTP_STATUS.BAD_REQUEST, `role debe ser uno de: ${Object.values(USER_ROLES).join(', ')}`);
  }
  if (!partial && !data.role) data.role = USER_ROLES.USER;
  return data;
};

const assertValidId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(HTTP_STATUS.NOT_FOUND, 'Usuario no encontrado');
};

export const listUsers = ({ role } = {}) => {
  if (role && !Object.values(USER_ROLES).includes(role)) {
    throw new HttpError(HTTP_STATUS.BAD_REQUEST, `role debe ser uno de: ${Object.values(USER_ROLES).join(', ')}`);
  }
  return userRepository.getAll(role ? { role } : {});
};

export const getUser = async (id) => {
  assertValidId(id);
  const user = await userRepository.getById(id);
  if (!user) throw new HttpError(HTTP_STATUS.NOT_FOUND, 'Usuario no encontrado');
  return user;
};

export const createUser = async (body) => {
  const data = validate(pick(body), { partial: false });
  if (await userRepository.getByEmail(data.email)) {
    throw new HttpError(HTTP_STATUS.CONFLICT, 'El email ya está registrado');
  }
  return userRepository.create(data);
};

export const updateUser = async (id, body) => {
  await getUser(id);
  const data = validate(pick(body), { partial: true });
  if (Object.keys(data).length === 0) throw new HttpError(HTTP_STATUS.BAD_REQUEST, 'No se enviaron campos para actualizar');
  if (data.email) {
    const existing = await userRepository.getByEmail(data.email);
    if (existing && String(existing._id) !== String(id)) {
      throw new HttpError(HTTP_STATUS.CONFLICT, 'El email ya está registrado');
    }
  }
  return userRepository.update(id, data);
};

export const deactivateUser = async (id) => {
  await getUser(id);
  await userRepository.deactivate(id);
};
