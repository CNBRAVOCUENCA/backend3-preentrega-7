import { expect } from 'chai';
import { api, expectError } from './helpers.js';

describe('Logger · GET /api/loggerTest', () => {
  it('genera los 6 niveles e informa la configuración del entorno de testing', async () => {
    const res = await api.get('/api/loggerTest');
    expect(res.status).to.equal(200);
    expect(res.body).to.include({ status: 'success', message: 'Se generó un log de cada nivel' });
    expect(res.body.payload).to.include({ entorno: 'test', nivelMinimo: 'error' });
    expect([...res.body.payload.nivelesQueSeMuestran, ...res.body.payload.nivelesQueNoSeMuestran]).to.have.members([
      'fatal', 'error', 'warning', 'info', 'http', 'debug',
    ]);
  });
});

describe('Swagger · /api/docs', () => {
  it('GET /api/docs/ sirve la interfaz de Swagger UI', async () => {
    const res = await api.get('/api/docs/');
    expect(res.status).to.equal(200);
    expect(res.headers['content-type']).to.match(/text\/html/);
    expect(res.text).to.include('swagger-ui');
  });

  it('GET /api/docs.json devuelve la especificación con los módulos documentados', async () => {
    const res = await api.get('/api/docs.json');
    expect(res.status).to.equal(200);
    expect(res.body.openapi).to.match(/^3\./);
    expect(res.body.info.title).to.equal('ShipNow API');
    expect(res.body.tags.map((t) => t.name)).to.include.members(['Users', 'Orders', 'Deliveries', 'Mocks', 'Logger']);
    expect(res.body.paths).to.include.keys('/users', '/orders', '/orders/{oid}', '/orders/{oid}/status', '/mocks/seed', '/loggerTest');
    expect(res.body.components.schemas).to.include.keys('User', 'Order', 'OrderItem', 'Delivery', 'ErrorResponse', 'SuccessResponse');
  });

  it('lo documentado en Swagger coincide con los códigos que prueba esta suite', async () => {
    const { body } = await api.get('/api/docs.json');
    expect(body.paths['/orders/{oid}'].get.responses).to.include.keys('200', '400', '404');
    expect(body.paths['/orders/{oid}/status'].patch.responses).to.include.keys('200', '400', '404', '409');
    expect(body.paths['/mocks/users'].get.responses).to.include.keys('200', '400');
    expect(body.paths['/users'].post.responses).to.include.keys('201', '400', '409');
  });

  it('los endpoints de archivos están documentados como multipart/form-data', async () => {
    const { body } = await api.get('/api/docs.json');
    const upload = body.paths['/users/{uid}/documents'].post;
    expect(upload.requestBody.content).to.have.property('multipart/form-data');
    expect(upload.requestBody.content['multipart/form-data'].schema.required).to.include.members(['document', 'documentType']);
    expect(upload.responses).to.include.keys('201', '400', '404', '413', '415');
    expect(body.paths['/orders/{oid}/receipts'].post.requestBody.content).to.have.property('multipart/form-data');
  });
});

describe('Errores generales', () => {
  it('ruta inexistente → 404 ROUTE_NOT_FOUND', async () => {
    const res = await api.get('/api/no-existe');
    expectError(res, 404, 'ROUTE_NOT_FOUND');
    expect(res.body.error).to.include({ path: '/api/no-existe', method: 'GET' });
  });

  it('JSON mal formado → 400 INVALID_JSON', async () => {
    const res = await api.post('/api/users').set('Content-Type', 'application/json').send('{mal json');
    expectError(res, 400, 'INVALID_JSON');
  });

  it('GET /api/health responde ok', async () => {
    const res = await api.get('/api/health');
    expect(res.status).to.equal(200);
    expect(res.body).to.deep.equal({ status: 'ok', service: 'ShipNow API' });
  });
});
