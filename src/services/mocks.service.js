import { faker } from '@faker-js/faker';
import { userRepository } from '../repositories/user.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { deliveryRepository } from '../repositories/delivery.repository.js';
import { buildUser, buildCourier, buildOrder, buildDeliveryForOrder } from '../mocks/generators.js';
import { DELIVERY_STATUS_BY_ORDER, ORDER_STATUS, MOCK_LIMITS, MOCK_COLLECTIONS } from '../constants/index.js';
import { logger } from '../config/index.js';
import { InvalidMockQuantityError, InvalidMockCollectionError, MockSeedError } from '../errors/index.js';

// ---------- Helpers ----------

// Valida una cantidad recibida por query: entero, positivo y dentro del máximo permitido.
// Rechaza negativos, cero, decimales, texto ("abc"), valores repetidos (?qty=1&qty=2) y excesos.
export const parseQty = (value, name = 'qty') => {
  if (value === undefined || value === '') return MOCK_LIMITS.DEFAULT_QTY;
  if (Array.isArray(value) || typeof value === 'boolean' || value === null || String(value).trim() === '') {
    throw new InvalidMockQuantityError(name, value, MOCK_LIMITS.MAX_QTY);
  }
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > MOCK_LIMITS.MAX_QTY) {
    throw new InvalidMockQuantityError(name, value, MOCK_LIMITS.MAX_QTY);
  }
  return n;
};

const times = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const publicView = ({ isMock, ...rest }) => rest; // no exponer el flag interno
const DELIVERABLE_STATUSES = Object.keys(DELIVERY_STATUS_BY_ORDER);
// Sin repartidores, un pedido no puede estar en camino ni entregado: queda pendiente o cancelado.
const NO_COURIER_STATUSES = [ORDER_STATUS.PENDING, ORDER_STATUS.CANCELLED];

// Arma un conjunto coherente: pedidos de clientes existentes y entregas con repartidores existentes.
const buildDataset = ({ users, couriers, orders, onlyDeliverable = false }) => {
  const userList = times(users, buildUser);
  const courierList = times(couriers, buildCourier);
  const orderList = times(orders, () => {
    const order = buildOrder(faker.helpers.arrayElement(userList)._id);
    if (onlyDeliverable) order.status = faker.helpers.arrayElement(DELIVERABLE_STATUSES);
    else if (couriers === 0) order.status = faker.helpers.arrayElement(NO_COURIER_STATUSES);
    return order;
  });
  const deliveryList = courierList.length
    ? orderList.map((o) => buildDeliveryForOrder(o, faker.helpers.arrayElement(courierList)._id)).filter(Boolean)
    : [];
  return { users: userList, couriers: courierList, orders: orderList, deliveries: deliveryList };
};

// ---------- Datos simulados (no se guardan) ----------

export const mockUsers = (qty) => {
  const n = parseQty(qty);
  logger.debug(`Generando ${n} usuarios mock (sin guardar)`);
  return times(n, buildUser).map(publicView);
};

export const mockCouriers = (qty) => times(parseQty(qty), buildCourier).map(publicView);

export const mockOrders = (qty) => {
  const n = parseQty(qty);
  const data = buildDataset({ users: Math.ceil(n / 2), couriers: 0, orders: n });
  return { users: data.users.map(publicView), orders: data.orders.map(publicView) };
};

export const mockDeliveries = (qty) => {
  const n = parseQty(qty);
  const data = buildDataset({ users: Math.ceil(n / 2), couriers: Math.max(1, Math.ceil(n / 3)), orders: n, onlyDeliverable: true });
  return {
    couriers: data.couriers.map(publicView),
    orders: data.orders.map(publicView),
    deliveries: data.deliveries.map(publicView),
  };
};

// ---------- Carga de datos de prueba en MongoDB ----------

const insertDataset = async (data) => {
  // Orden: primero las entidades referenciadas, después las que las referencian.
  // Si algo falla a mitad de camino se borra lo insertado de este lote y se informa un MockSeedError.
  try {
    await userRepository.insertMany([...data.users, ...data.couriers]);
    await orderRepository.insertMany(data.orders);
    await deliveryRepository.insertMany(data.deliveries);
  } catch (error) {
    logger.error(`Falló la carga de mocks en MongoDB: ${error.message}. Se deshace el lote.`);
    await rollback(data).catch((rollbackError) => logger.error(`No se pudo deshacer el lote de mocks: ${rollbackError.message}`));
    throw new MockSeedError(error);
  }
  return {
    [MOCK_COLLECTIONS.USERS]: data.users.length,
    [MOCK_COLLECTIONS.COURIERS]: data.couriers.length,
    [MOCK_COLLECTIONS.ORDERS]: data.orders.length,
    [MOCK_COLLECTIONS.DELIVERIES]: data.deliveries.length,
  };
};

const rollback = async (data) => {
  const ids = (list) => list.map((d) => d._id);
  await deliveryRepository.deleteByIds(ids(data.deliveries));
  await orderRepository.deleteByIds(ids(data.orders));
  await userRepository.deleteByIds(ids([...data.users, ...data.couriers]));
};

// POST /api/mocks/seed?qty=10&coleccion=usuarios → inserta qty registros de esa colección
// (y lo mínimo necesario para que las referencias existan).
export const seedCollection = async (qtyParam, coleccion = MOCK_COLLECTIONS.USERS) => {
  const qty = parseQty(qtyParam);
  let data;
  switch (coleccion) {
    case MOCK_COLLECTIONS.USERS:
      data = buildDataset({ users: qty, couriers: 0, orders: 0 });
      break;
    case MOCK_COLLECTIONS.COURIERS:
      data = buildDataset({ users: 0, couriers: qty, orders: 0 });
      break;
    case MOCK_COLLECTIONS.ORDERS:
      data = buildDataset({ users: Math.ceil(qty / 2), couriers: 0, orders: qty });
      break;
    case MOCK_COLLECTIONS.DELIVERIES:
      data = buildDataset({ users: Math.ceil(qty / 2), couriers: Math.max(1, Math.ceil(qty / 3)), orders: qty, onlyDeliverable: true });
      break;
    default:
      throw new InvalidMockCollectionError(coleccion, Object.values(MOCK_COLLECTIONS));
  }
  const detalle = await insertDataset(data);
  logger.info(`Mocks insertados en "${coleccion}": ${detalle[coleccion]}`, { detalle });
  return { insertados: detalle[coleccion], coleccion, detalle };
};

// POST /api/mocks/seed/all?users=10&couriers=3&orders=20 → carga un escenario completo y relacionado.
export const seedAll = async ({ users, couriers, orders }) => {
  const data = buildDataset({
    users: parseQty(users ?? 10, 'users'),
    couriers: parseQty(couriers ?? 3, 'couriers'),
    orders: parseQty(orders ?? 20, 'orders'),
  });
  const detalle = await insertDataset(data);
  const insertados = Object.values(detalle).reduce((a, b) => a + b, 0);
  logger.info(`Escenario completo de mocks insertado: ${insertados} registros`, { detalle });
  return { insertados, detalle };
};

// DELETE /api/mocks → borra solo los registros generados por el mocking (isMock: true).
export const clearMocks = async () => {
  const entregas = await deliveryRepository.deleteMocks();
  const pedidos = await orderRepository.deleteMocks();
  const usuarios = await userRepository.deleteMocks();
  logger.info(`Mocks eliminados: ${usuarios} usuarios, ${pedidos} pedidos, ${entregas} entregas`);
  return { eliminados: { usuarios_y_repartidores: usuarios, pedidos, entregas } };
};
