import { expect } from 'chai';
import { api, clearDatabase, createUser, createOrder, validOrder, expectError, expectSuccess, NON_EXISTENT_ID } from './helpers.js';

describe('Orders · /api/orders', () => {
  let user;

  beforeEach(async () => {
    await clearDatabase();
    user = await createUser(); // cada pedido necesita un cliente válido, creado dentro del test
  });

  describe('POST /api/orders', () => {
    it('crea un pedido PENDING y calcula el total en el servidor', async () => {
      const res = await api.post('/api/orders').send(validOrder(user._id, { total: 1 }));

      expectSuccess(res, 201);
      const order = res.body.payload;
      expect(order).to.include.all.keys('_id', 'user', 'items', 'total', 'address', 'status', 'priority', 'createdAt');
      expect(order.status).to.equal('PENDING');
      expect(order.priority).to.equal('NORMAL');
      expect(order.total).to.equal(2 * 12500 + 3000); // se ignora el total enviado
      expect(order.user).to.equal(user._id);
      expect(order.items).to.have.lengthOf(2);
    });

    it('sin items → 400 VALIDATION_ERROR', async () => {
      expectError(await api.post('/api/orders').send(validOrder(user._id, { items: [] })), 400, 'VALIDATION_ERROR');
    });

    it('item con cantidad 0 → 400 VALIDATION_ERROR', async () => {
      const res = await api.post('/api/orders').send(validOrder(user._id, { items: [{ description: 'Caja', quantity: 0, unitPrice: 10 }] }));
      expectError(res, 400, 'VALIDATION_ERROR');
      expect(res.body.error.details.field).to.equal('items[0].quantity');
    });

    it('dirección incompleta → 400 VALIDATION_ERROR con los campos faltantes', async () => {
      const res = await api.post('/api/orders').send(validOrder(user._id, { address: { street: 'Calle 1' } }));
      expectError(res, 400, 'VALIDATION_ERROR');
      expect(res.body.error.details.missing).to.have.members(['city', 'province', 'zipCode']);
    });

    it('cliente inexistente → 404 USER_NOT_FOUND', async () => {
      expectError(await api.post('/api/orders').send(validOrder(NON_EXISTENT_ID)), 404, 'USER_NOT_FOUND');
    });

    it('prioridad inválida → 400 VALIDATION_ERROR', async () => {
      expectError(await api.post('/api/orders').send(validOrder(user._id, { priority: 'YA' })), 400, 'VALIDATION_ERROR');
    });
  });

  describe('GET /api/orders', () => {
    it('lista los pedidos y filtra por estado', async () => {
      const a = await createOrder(user._id);
      await createOrder(user._id);
      await api.patch(`/api/orders/${a._id}/status`).send({ status: 'CONFIRMED' });

      const all = await api.get('/api/orders');
      expectSuccess(all);
      expect(all.body.payload).to.be.an('array').with.lengthOf(2);

      const confirmed = await api.get('/api/orders?status=CONFIRMED');
      expectSuccess(confirmed);
      expect(confirmed.body.payload).to.have.lengthOf(1);
      expect(confirmed.body.payload[0]._id).to.equal(a._id);
    });

    it('estado de filtro inválido → 400 VALIDATION_ERROR', async () => {
      expectError(await api.get('/api/orders?status=VOLANDO'), 400, 'VALIDATION_ERROR');
    });
  });

  describe('GET /api/orders/:oid', () => {
    it('devuelve el pedido por id', async () => {
      const order = await createOrder(user._id);
      const res = await api.get(`/api/orders/${order._id}`);
      expectSuccess(res);
      expect(res.body.payload).to.include({ _id: order._id, status: 'PENDING', total: order.total });
    });

    it('pedido inexistente → 404 ORDER_NOT_FOUND', async () => {
      expectError(await api.get(`/api/orders/${NON_EXISTENT_ID}`), 404, 'ORDER_NOT_FOUND');
    });

    it('id inválido → 400 INVALID_ID', async () => {
      expectError(await api.get('/api/orders/abc'), 400, 'INVALID_ID');
    });
  });

  describe('PATCH /api/orders/:oid/status', () => {
    it('recorre PENDING → CONFIRMED → IN_TRANSIT → DELIVERED', async () => {
      const order = await createOrder(user._id);
      for (const status of ['CONFIRMED', 'IN_TRANSIT', 'DELIVERED']) {
        const res = await api.patch(`/api/orders/${order._id}/status`).send({ status });
        expectSuccess(res);
        expect(res.body.payload.status).to.equal(status);
      }
    });

    it('transición no permitida → 409 INVALID_ORDER_STATUS con los estados permitidos', async () => {
      const order = await createOrder(user._id);
      const res = await api.patch(`/api/orders/${order._id}/status`).send({ status: 'DELIVERED' });
      expectError(res, 409, 'INVALID_ORDER_STATUS');
      expect(res.body.error.details).to.deep.equal({ from: 'PENDING', to: 'DELIVERED', allowed: ['CONFIRMED', 'CANCELLED'] });
    });

    it('un pedido cancelado no cambia más → 409', async () => {
      const order = await createOrder(user._id);
      await api.patch(`/api/orders/${order._id}/status`).send({ status: 'CANCELLED' });
      expectError(await api.patch(`/api/orders/${order._id}/status`).send({ status: 'CONFIRMED' }), 409, 'INVALID_ORDER_STATUS');
    });

    it('estado desconocido → 400 VALIDATION_ERROR', async () => {
      const order = await createOrder(user._id);
      expectError(await api.patch(`/api/orders/${order._id}/status`).send({ status: 'VOLANDO' }), 400, 'VALIDATION_ERROR');
    });

    it('pedido inexistente → 404 ORDER_NOT_FOUND', async () => {
      expectError(await api.patch(`/api/orders/${NON_EXISTENT_ID}/status`).send({ status: 'CONFIRMED' }), 404, 'ORDER_NOT_FOUND');
    });
  });
});
