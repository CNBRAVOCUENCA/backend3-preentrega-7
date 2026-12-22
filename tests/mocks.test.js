import { expect } from 'chai';
import { api, clearDatabase, expectError } from './helpers.js';
import { UserModel } from '../src/models/user.model.js';
import { OrderModel } from '../src/models/order.model.js';

describe('Mocks · /api/mocks', () => {
  beforeEach(clearDatabase);

  describe('Generación (no guarda)', () => {
    it('GET /mocks/users?qty=3 devuelve 3 usuarios simulados sin guardarlos', async () => {
      const res = await api.get('/api/mocks/users?qty=3');
      expect(res.status).to.equal(200);
      expect(res.body).to.be.an('array').with.lengthOf(3);
      expect(res.body[0]).to.include.all.keys('_id', 'first_name', 'last_name', 'email', 'role');
      expect(res.body[0]).to.not.have.property('isMock');
      expect(await UserModel.countDocuments()).to.equal(0);
    });

    it('GET /mocks/couriers devuelve repartidores con vehículo (5 por defecto)', async () => {
      const res = await api.get('/api/mocks/couriers');
      expect(res.status).to.equal(200);
      expect(res.body).to.have.lengthOf(5);
      for (const c of res.body) {
        expect(c.role).to.equal('COURIER');
        expect(c.vehicle).to.be.a('string');
      }
    });

    it('GET /mocks/orders devuelve pedidos que apuntan a los usuarios generados', async () => {
      const res = await api.get('/api/mocks/orders?qty=4');
      expect(res.status).to.equal(200);
      expect(res.body).to.have.all.keys('users', 'orders');
      const ids = res.body.users.map((u) => u._id);
      expect(res.body.orders).to.have.lengthOf(4);
      for (const o of res.body.orders) expect(ids).to.include(o.user);
    });

    it('GET /mocks/deliveries devuelve entregas coherentes con su pedido', async () => {
      const res = await api.get('/api/mocks/deliveries?qty=6');
      expect(res.status).to.equal(200);
      expect(res.body).to.have.all.keys('couriers', 'orders', 'deliveries');
      const orderIds = res.body.orders.map((o) => o._id);
      for (const d of res.body.deliveries) expect(orderIds).to.include(d.order);
    });
  });

  describe('Cantidades inválidas → 400 INVALID_MOCK_QUANTITY', () => {
    for (const qty of ['-5', '0', '2.5', 'abc', '1000']) {
      it(`qty=${qty}`, async () => {
        const res = await api.get(`/api/mocks/users?qty=${qty}`);
        expectError(res, 400, 'INVALID_MOCK_QUANTITY');
        expect(res.body.error.details).to.include({ param: 'qty', min: 1, max: 100 });
      });
    }

    it('cantidad negativa por body en la carga', async () => {
      const res = await api.post('/api/mocks/seed').send({ qty: -3 });
      expectError(res, 400, 'INVALID_MOCK_QUANTITY');
      expect(res.body.error.message).to.match(/negativa/);
    });
  });

  describe('Carga en MongoDB', () => {
    it('POST /mocks/seed (body) inserta pedidos con sus clientes', async () => {
      const res = await api.post('/api/mocks/seed').send({ qty: 4, coleccion: 'pedidos' });
      expect(res.status).to.equal(201);
      expect(res.body).to.include({ insertados: 4, coleccion: 'pedidos' });
      expect(res.body.detalle).to.include({ pedidos: 4, usuarios: 2 });
      expect(await OrderModel.countDocuments()).to.equal(4);
    });

    it('POST /mocks/seed (query) inserta usuarios', async () => {
      const res = await api.post('/api/mocks/seed?qty=3');
      expect(res.status).to.equal(201);
      expect(res.body.insertados).to.equal(3);
      expect(await UserModel.countDocuments()).to.equal(3);
    });

    it('colección inexistente → 400 INVALID_MOCK_COLLECTION', async () => {
      const res = await api.post('/api/mocks/seed').send({ qty: 2, coleccion: 'gatos' });
      expectError(res, 400, 'INVALID_MOCK_COLLECTION');
      expect(res.body.error.details.allowed).to.include('pedidos');
    });

    it('POST /mocks/seed/all carga un escenario y DELETE /mocks lo borra', async () => {
      const seed = await api.post('/api/mocks/seed/all').send({ users: 3, couriers: 2, orders: 5 });
      expect(seed.status).to.equal(201);
      expect(seed.body.detalle).to.include({ usuarios: 3, repartidores: 2, pedidos: 5 });

      const del = await api.delete('/api/mocks');
      expect(del.status).to.equal(200);
      expect(del.body.eliminados).to.include({ usuarios_y_repartidores: 5, pedidos: 5 });
      expect(await UserModel.countDocuments()).to.equal(0);
    });

    it('si MongoDB falla durante la carga → 500 MOCK_SEED_FAILED y no quedan datos a medias', async () => {
      const original = OrderModel.insertMany;
      OrderModel.insertMany = async () => {
        throw new Error('conexión perdida (simulada)');
      };
      try {
        const res = await api.post('/api/mocks/seed').send({ qty: 4, coleccion: 'pedidos' });
        expectError(res, 500, 'MOCK_SEED_FAILED');
        expect(await UserModel.countDocuments()).to.equal(0); // se deshizo el lote
      } finally {
        OrderModel.insertMany = original;
      }
    });
  });
});
