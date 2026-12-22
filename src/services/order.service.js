import { orderRepository } from '../repositories/order.repository.js';
import { userRepository } from '../repositories/user.repository.js';
import { ORDER_STATUS, ORDER_PRIORITY, ORDER_TRANSITIONS } from '../constants/index.js';
import { ValidationError, OrderNotFoundError, UserNotFoundError, InvalidOrderStatusError } from '../errors/index.js';
import { assertValidId } from '../utils/validators.js';
import { logger } from '../config/index.js';

const ADDRESS_FIELDS = ['street', 'city', 'province', 'zipCode'];

const validateItems = (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ValidationError('items debe ser una lista con al menos un elemento', { field: 'items' });
  }
  return items.map((item, i) => {
    const quantity = Number(item?.quantity);
    const unitPrice = Number(item?.unitPrice);
    if (!item?.description || !String(item.description).trim()) {
      throw new ValidationError(`items[${i}].description es obligatorio`, { field: `items[${i}].description` });
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw new ValidationError(`items[${i}].quantity debe ser un entero mayor a 0`, { field: `items[${i}].quantity` });
    }
    if (Number.isNaN(unitPrice) || unitPrice < 0) {
      throw new ValidationError(`items[${i}].unitPrice debe ser un número mayor o igual a 0`, { field: `items[${i}].unitPrice` });
    }
    return { description: String(item.description).trim(), quantity, unitPrice };
  });
};

const validateAddress = (address) => {
  const missing = ADDRESS_FIELDS.filter((f) => !address?.[f] || !String(address[f]).trim());
  if (missing.length) throw new ValidationError('La dirección está incompleta', { field: 'address', missing });
  return Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, String(address[f]).trim()]));
};

export const listOrders = ({ status, user } = {}) => {
  const filter = {};
  if (status) {
    if (!Object.values(ORDER_STATUS).includes(status)) {
      throw new ValidationError(`status debe ser uno de: ${Object.values(ORDER_STATUS).join(', ')}`, { field: 'status' });
    }
    filter.status = status;
  }
  if (user) {
    assertValidId(user, 'usuario');
    filter.user = user;
  }
  return orderRepository.getAll(filter);
};

export const getOrder = async (id) => {
  assertValidId(id, 'pedido');
  const order = await orderRepository.getById(id);
  if (!order) throw new OrderNotFoundError(id);
  return order;
};

// El total se calcula en el servidor; el estado inicial siempre es PENDING.
export const createOrder = async (body = {}) => {
  assertValidId(body.user, 'usuario');
  const user = await userRepository.getById(body.user);
  if (!user) throw new UserNotFoundError(body.user);
  const items = validateItems(body.items);
  const address = validateAddress(body.address);
  const priority = body.priority ?? ORDER_PRIORITY.NORMAL;
  if (!Object.values(ORDER_PRIORITY).includes(priority)) {
    throw new ValidationError(`priority debe ser uno de: ${Object.values(ORDER_PRIORITY).join(', ')}`, { field: 'priority' });
  }
  const total = items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0);
  const order = await orderRepository.create({ user: user._id, items, address, priority, total, status: ORDER_STATUS.PENDING });
  logger.info(`Pedido creado ${order._id} para el usuario ${user._id} (total $${total})`);
  logger.warning(`Pedido ${order._id} sin repartidor asignado`);
  return order;
};

export const changeOrderStatus = async (id, newStatus) => {
  if (!Object.values(ORDER_STATUS).includes(newStatus)) {
    throw new ValidationError(`status debe ser uno de: ${Object.values(ORDER_STATUS).join(', ')}`, { field: 'status' });
  }
  const order = await getOrder(id);
  const allowed = ORDER_TRANSITIONS[order.status];
  if (!allowed.includes(newStatus)) throw new InvalidOrderStatusError(order.status, newStatus, allowed);
  const updated = await orderRepository.update(id, { status: newStatus });
  logger.info(`Pedido ${id}: ${order.status} → ${newStatus}`);
  return updated;
};
