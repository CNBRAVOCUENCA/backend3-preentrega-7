import { expect } from 'chai';
import { api, clearDatabase, createUser, createOrder, expectError, expectSuccess, NON_EXISTENT_ID } from './helpers.js';
import { DeliveryModel } from '../src/models/delivery.model.js';

describe('Deliveries · /api/deliveries', () => {
  let order;
  let delivery;

  // Escenario controlado: un cliente, un repartidor, un pedido confirmado y su entrega ASSIGNED.
  beforeEach(async () => {
    await clearDatabase();
    const client = await createUser();
    const courier = await createUser({ role: 'COURIER' });
    order = await createOrder(client._id);
    await api.patch(`/api/orders/${order._id}/status`).send({ status: 'CONFIRMED' });
    const doc = await DeliveryModel.create({
      order: order._id,
      courier: courier._id,
      trackingCode: `SN-TEST-${Date.now()}`,
      estimatedAt: new Date(Date.now() + 86400000),
    });
    delivery = { _id: String(doc._id) };
  });

  it('GET lista las entregas con su estructura', async () => {
    const res = await api.get('/api/deliveries');
    expectSuccess(res);
    expect(res.body.payload).to.have.lengthOf(1);
    expect(res.body.payload[0]).to.include.all.keys('_id', 'order', 'courier', 'status', 'trackingCode', 'estimatedAt');
    expect(res.body.payload[0].status).to.equal('ASSIGNED');
  });

  it('GET por id inexistente → 404 DELIVERY_NOT_FOUND', async () => {
    expectError(await api.get(`/api/deliveries/${NON_EXISTENT_ID}`), 404, 'DELIVERY_NOT_FOUND');
  });

  it('PATCH status mueve la entrega y sincroniza el pedido', async () => {
    let res = await api.patch(`/api/deliveries/${delivery._id}/status`).send({ status: 'PICKED_UP' });
    expectSuccess(res);
    expect(res.body.payload.status).to.equal('PICKED_UP');
    expect((await api.get(`/api/orders/${order._id}`)).body.payload.status).to.equal('IN_TRANSIT');

    await api.patch(`/api/deliveries/${delivery._id}/status`).send({ status: 'IN_TRANSIT' });
    res = await api.patch(`/api/deliveries/${delivery._id}/status`).send({ status: 'DELIVERED' });
    expectSuccess(res);
    expect(res.body.payload.deliveredAt).to.be.a('string');
    expect((await api.get(`/api/orders/${order._id}`)).body.payload.status).to.equal('DELIVERED');
  });

  it('transición no permitida → 409 INVALID_DELIVERY_STATUS', async () => {
    const res = await api.patch(`/api/deliveries/${delivery._id}/status`).send({ status: 'DELIVERED' });
    expectError(res, 409, 'INVALID_DELIVERY_STATUS');
    expect(res.body.error.details.allowed).to.deep.equal(['PICKED_UP', 'FAILED']);
  });

  it('estado desconocido → 400 VALIDATION_ERROR', async () => {
    expectError(await api.patch(`/api/deliveries/${delivery._id}/status`).send({ status: 'PERDIDO' }), 400, 'VALIDATION_ERROR');
  });
});
