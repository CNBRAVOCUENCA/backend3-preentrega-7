import mongoose from 'mongoose';
import { fakerES_MX as faker } from '@faker-js/faker';
import {
  USER_ROLES,
  ORDER_STATUS,
  ORDER_PRIORITY,
  DELIVERY_STATUS_BY_ORDER,
  DELIVERY_STATUS,
} from '../constants/index.js';

// Fábricas de datos simulados. Solo arman objetos con la misma forma que los modelos;
// no guardan nada (eso lo hace el service usando los repositories).

const newId = () => new mongoose.Types.ObjectId();
const pick = (values) => faker.helpers.arrayElement(Object.values(values));

const PROVINCES = ['Buenos Aires', 'Córdoba', 'Santa Fe', 'Mendoza', 'Tucumán', 'Neuquén', 'Salta'];
const PRODUCTS = ['Caja chica', 'Caja mediana', 'Sobre documentos', 'Pallet', 'Paquete frágil', 'Electrodoméstico', 'Ropa', 'Libros'];
const VEHICLES = ['Moto', 'Auto', 'Bicicleta', 'Utilitario', 'Camión liviano'];

const uniqueEmail = (first, last) =>
  `${faker.helpers.slugify(`${first}.${last}`).toLowerCase()}.${faker.string.alphanumeric(5).toLowerCase()}@test.com`;

const buildPerson = (role) => {
  const first_name = faker.person.firstName();
  const last_name = faker.person.lastName();
  return {
    _id: newId(),
    first_name,
    last_name,
    email: uniqueEmail(first_name, last_name),
    phone: faker.phone.number({ style: 'national' }),
    role,
    active: true,
    vehicle: role === USER_ROLES.COURIER ? faker.helpers.arrayElement(VEHICLES) : null,
    isMock: true,
  };
};

// Clientes: en su mayoría USER, con algún ADMIN.
export const buildUser = () =>
  buildPerson(faker.helpers.weightedArrayElement([
    { weight: 9, value: USER_ROLES.USER },
    { weight: 1, value: USER_ROLES.ADMIN },
  ]));

export const buildCourier = () => buildPerson(USER_ROLES.COURIER);

const buildItems = () =>
  Array.from({ length: faker.number.int({ min: 1, max: 4 }) }, () => ({
    description: faker.helpers.arrayElement(PRODUCTS),
    quantity: faker.number.int({ min: 1, max: 5 }),
    unitPrice: Number(faker.commerce.price({ min: 1500, max: 60000, dec: 0 })),
  }));

// Pedido asociado a un cliente existente (userId).
export const buildOrder = (userId) => {
  const items = buildItems();
  return {
    _id: newId(),
    user: userId,
    items,
    total: items.reduce((acc, i) => acc + i.quantity * i.unitPrice, 0),
    address: {
      street: `${faker.location.street()} ${faker.location.buildingNumber()}`,
      city: faker.location.city(),
      province: faker.helpers.arrayElement(PROVINCES),
      zipCode: faker.location.zipCode('####'),
    },
    status: pick(ORDER_STATUS),
    priority: pick(ORDER_PRIORITY),
    isMock: true,
  };
};

// Entrega coherente con el estado del pedido. Devuelve null si el pedido todavía no tiene entrega
// (PENDING o CANCELLED). Siempre lleva un repartidor (role COURIER).
export const buildDeliveryForOrder = (order, courierId) => {
  const allowed = DELIVERY_STATUS_BY_ORDER[order.status];
  if (!allowed) return null;
  const status = faker.helpers.arrayElement(allowed);
  const estimatedAt = faker.date.soon({ days: 7 });
  return {
    _id: newId(),
    order: order._id,
    courier: courierId,
    status,
    trackingCode: `SN-${faker.string.alphanumeric({ length: 10, casing: 'upper' })}`,
    estimatedAt,
    deliveredAt: status === DELIVERY_STATUS.DELIVERED ? faker.date.recent({ days: 5 }) : null,
    isMock: true,
  };
};
