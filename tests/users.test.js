import { expect } from 'chai';
import { api, clearDatabase, createUser, validUser, expectError, expectSuccess, NON_EXISTENT_ID } from './helpers.js';

describe('Users · /api/users', () => {
  beforeEach(clearDatabase);

  describe('GET /api/users', () => {
    it('devuelve la lista de usuarios activos con su estructura', async () => {
      await createUser({ first_name: 'Ana' });
      await createUser({ first_name: 'Luis', role: 'COURIER' });

      const res = await api.get('/api/users');

      expectSuccess(res);
      expect(res.body.payload).to.be.an('array').with.lengthOf(2);
      for (const user of res.body.payload) {
        expect(user).to.include.all.keys('_id', 'first_name', 'last_name', 'email', 'role', 'active');
        expect(user).to.not.have.property('isMock');
        expect(user).to.not.have.property('__v');
      }
    });

    it('filtra por rol', async () => {
      await createUser();
      await createUser({ role: 'COURIER' });

      const res = await api.get('/api/users?role=COURIER');

      expectSuccess(res);
      expect(res.body.payload).to.have.lengthOf(1);
      expect(res.body.payload[0].role).to.equal('COURIER');
    });

    it('rol inexistente → 400 VALIDATION_ERROR', async () => {
      expectError(await api.get('/api/users?role=PIRATA'), 400, 'VALIDATION_ERROR');
    });
  });

  describe('GET /api/users/:uid', () => {
    it('devuelve el usuario pedido', async () => {
      const user = await createUser({ first_name: 'Ana' });
      const res = await api.get(`/api/users/${user._id}`);
      expectSuccess(res);
      expect(res.body.payload).to.include({ _id: user._id, first_name: 'Ana', role: 'USER' });
    });

    it('usuario inexistente → 404 USER_NOT_FOUND', async () => {
      const res = await api.get(`/api/users/${NON_EXISTENT_ID}`);
      expectError(res, 404, 'USER_NOT_FOUND');
      expect(res.body.error.details).to.deep.equal({ id: NON_EXISTENT_ID });
    });

    it('id con formato inválido → 400 INVALID_ID', async () => {
      expectError(await api.get('/api/users/abc'), 400, 'INVALID_ID');
    });
  });

  describe('POST /api/users', () => {
    it('crea un usuario con rol USER por defecto y email en minúsculas', async () => {
      const res = await api.post('/api/users').send(validUser({ email: 'ANA.Perez@ShipNow-Test.com' }));
      expectSuccess(res, 201);
      expect(res.body.payload).to.include({ email: 'ana.perez@shipnow-test.com', role: 'USER', active: true });
    });

    it('datos incompletos → 400 VALIDATION_ERROR indicando el campo', async () => {
      const res = await api.post('/api/users').send({ first_name: 'Ana' });
      expectError(res, 400, 'VALIDATION_ERROR');
      expect(res.body.error.details).to.have.property('field');
    });

    it('email repetido → 409 EMAIL_ALREADY_EXISTS', async () => {
      const data = validUser();
      await api.post('/api/users').send(data);
      expectError(await api.post('/api/users').send(data), 409, 'EMAIL_ALREADY_EXISTS');
    });
  });

  describe('PUT y DELETE /api/users/:uid', () => {
    it('modifica un usuario', async () => {
      const user = await createUser();
      const res = await api.put(`/api/users/${user._id}`).send({ phone: '11 5555 0000' });
      expectSuccess(res);
      expect(res.body.payload.phone).to.equal('11 5555 0000');
    });

    it('body vacío → 400 EMPTY_UPDATE', async () => {
      const user = await createUser();
      expectError(await api.put(`/api/users/${user._id}`).send({}), 400, 'EMPTY_UPDATE');
    });

    it('desactiva un usuario y deja de aparecer en el listado', async () => {
      const user = await createUser();
      const res = await api.delete(`/api/users/${user._id}`);
      expect(res.status).to.equal(200);
      expect(res.body).to.deep.equal({ status: 'success', message: 'Usuario desactivado' });
      expectError(await api.get(`/api/users/${user._id}`), 404, 'USER_NOT_FOUND');
    });
  });
});
