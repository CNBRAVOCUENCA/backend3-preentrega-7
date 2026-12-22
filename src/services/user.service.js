import { userRepository } from '../repositories/user.repository.js';
import { USER_ROLES } from '../constants/index.js';
import { ValidationError, UserNotFoundError, EmailAlreadyExistsError, EmptyUpdateError } from '../errors/index.js';
import { EMAIL_REGEX, assertValidId } from '../utils/validators.js';
const EDITABLE_FIELDS = ['first_name', 'last_name', 'email', 'phone', 'role'];
const pick = (body = {}) => Object.fromEntries(Object.entries(body).filter(([k]) => EDITABLE_FIELDS.includes(k)));

const validate = (data, { partial }) => {
  for (const field of ['first_name', 'last_name', 'email']) {
    if ((!partial || field in data) && (!data[field] || !String(data[field]).trim())) {
      throw new ValidationError(`${field} es obligatorio`, { field });
    }
  }
  if ('email' in data) {
    data.email = String(data.email).trim().toLowerCase();
    if (!EMAIL_REGEX.test(data.email)) throw new ValidationError('El email no tiene un formato válido', { field: 'email' });
  }
  if ('role' in data && !Object.values(USER_ROLES).includes(data.role)) {
    throw new ValidationError(`role debe ser uno de: ${Object.values(USER_ROLES).join(', ')}`, { field: 'role' });
  }
  if (!partial && !data.role) data.role = USER_ROLES.USER;
  return data;
};

export const listUsers = ({ role } = {}) => {
  if (role && !Object.values(USER_ROLES).includes(role)) {
    throw new ValidationError(`role debe ser uno de: ${Object.values(USER_ROLES).join(', ')}`, { field: 'role' });
  }
  return userRepository.getAll(role ? { role } : {});
};

export const getUser = async (id) => {
  assertValidId(id, 'usuario');
  const user = await userRepository.getById(id);
  if (!user) throw new UserNotFoundError(id);
  return user;
};

export const createUser = async (body) => {
  const data = validate(pick(body), { partial: false });
  if (await userRepository.getByEmail(data.email)) {
    throw new EmailAlreadyExistsError(data.email);
  }
  return userRepository.create(data);
};

export const updateUser = async (id, body) => {
  await getUser(id);
  const data = validate(pick(body), { partial: true });
  if (Object.keys(data).length === 0) throw new EmptyUpdateError();
  if (data.email) {
    const existing = await userRepository.getByEmail(data.email);
    if (existing && String(existing._id) !== String(id)) {
      throw new EmailAlreadyExistsError(data.email);
    }
  }
  return userRepository.update(id, data);
};

export const deactivateUser = async (id) => {
  await getUser(id);
  await userRepository.deactivate(id);
};
