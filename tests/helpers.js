import { expect } from 'chai';
import request from 'supertest';
import app from '../src/app.js';
import { UserModel } from '../src/models/user.model.js';
import { OrderModel } from '../src/models/order.model.js';
import { DeliveryModel } from '../src/models/delivery.model.js';
import { ProductModel } from '../src/models/product.model.js';

// Cliente HTTP sobre la app de Express (sin levantar el servidor).
export const api = request(app);

export const NON_EXISTENT_ID = '000000000000000000000000';

// Limpieza: deja todas las colecciones vacías. Se usa en beforeEach de cada archivo,
// así ningún test depende de lo que dejó otro ni del orden de ejecución.
export const clearDatabase = async () => {
  await Promise.all([UserModel, OrderModel, DeliveryModel, ProductModel].map((Model) => Model.deleteMany({})));
};

// Datos controlados y descartables, creados dentro del entorno de testing.
let counter = 0;
export const validUser = (overrides = {}) => {
  counter += 1;
  return { first_name: 'Test', last_name: 'User', email: `test.user.${Date.now()}.${counter}@shipnow-test.com`, ...overrides };
};

export const validOrder = (userId, overrides = {}) => ({
  user: userId,
  items: [
    { description: 'Caja mediana', quantity: 2, unitPrice: 12500 },
    { description: 'Sobre documentos', quantity: 1, unitPrice: 3000 },
  ],
  address: { street: 'Av. Corrientes 1234', city: 'CABA', province: 'Buenos Aires', zipCode: '1043' },
  ...overrides,
});

export const createUser = async (overrides) => {
  const res = await api.post('/api/users').send(validUser(overrides));
  expect(res.status).to.equal(201);
  return res.body.payload;
};

export const createOrder = async (userId, overrides) => {
  const res = await api.post('/api/orders').send(validOrder(userId, overrides));
  expect(res.status).to.equal(201);
  return res.body.payload;
};

// Valida el formato de error definido en el Módulo 3.
export const expectError = (res, status, code) => {
  expect(res.status).to.equal(status);
  expect(res.headers['content-type']).to.match(/application\/json/);
  expect(res.body).to.have.property('status', 'error');
  expect(res.body.error).to.include.all.keys('code', 'message', 'path', 'method', 'timestamp');
  expect(res.body.error.code).to.equal(code);
  expect(res.body.error.message).to.be.a('string').and.not.be.empty;
  expect(new Date(res.body.error.timestamp).toString()).to.not.equal('Invalid Date');
};

export const expectSuccess = (res, status = 200) => {
  expect(res.status).to.equal(status);
  expect(res.body).to.have.property('status', 'success');
  expect(res.body).to.have.property('payload');
};
