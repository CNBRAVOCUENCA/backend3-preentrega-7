import fs from 'node:fs';
import path from 'node:path';
import { expect } from 'chai';
import { api, clearDatabase, createUser, createOrder, expectError, NON_EXISTENT_ID } from './helpers.js';
import { UPLOAD_ROOT } from '../src/config/index.js';
import { DeliveryModel } from '../src/models/delivery.model.js';

// Archivos de prueba generados en memoria (no hay archivos reales en el repo).
const PDF = Buffer.from('%PDF-1.4\n% archivo de prueba ShipNow\n%%EOF');
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const TXT = Buffer.from('esto no es un documento permitido');

const fileExists = (relativePath) => fs.existsSync(path.join(UPLOAD_ROOT, relativePath));
const countFiles = (dir) => {
  const full = path.join(UPLOAD_ROOT, dir);
  return fs.existsSync(full) ? fs.readdirSync(full).length : 0;
};

describe('Archivos · Multer', () => {
  let user;
  let courier;

  beforeEach(async () => {
    await clearDatabase();
    await fs.promises.rm(UPLOAD_ROOT, { recursive: true, force: true });
    user = await createUser();
    courier = await createUser({ role: 'COURIER' });
  });

  describe('POST /api/users/:uid/documents', () => {
    it('sube un documento, lo guarda en su carpeta y registra solo los metadatos', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('document', PDF, { filename: 'dni-frente.pdf', contentType: 'application/pdf' });

      expect(res.status).to.equal(201);
      expect(res.body.status).to.equal('success');
      const doc = res.body.payload.document;
      expect(doc).to.include({ originalName: 'dni-frente.pdf', mimeType: 'application/pdf', documentType: 'IDENTIFICATION', size: PDF.length });
      expect(doc.fileName).to.match(/^\d+-[a-f0-9]{16}\.pdf$/); // nombre generado, no el original
      expect(doc.path).to.equal(`users/documents/${doc.fileName}`);
      expect(doc).to.have.property('uploadedAt');
      expect(doc).to.not.have.property('buffer');
      expect(res.body.payload.user.documents).to.have.lengthOf(1);
      expect(fileExists(doc.path)).to.equal(true);

      const list = await api.get(`/api/users/${user._id}/documents`);
      expect(list.status).to.equal(200);
      expect(list.body.payload).to.have.lengthOf(1);
    });

    it('una licencia de repartidor va a users/licenses (aunque documentType llegue después del archivo)', async () => {
      const res = await api
        .post(`/api/users/${courier._id}/documents`)
        .attach('document', PNG, { filename: 'licencia.png', contentType: 'image/png' })
        .field('documentType', 'DRIVER_LICENSE');

      expect(res.status).to.equal(201);
      expect(res.body.payload.document.path).to.match(/^users\/licenses\//);
      expect(fileExists(res.body.payload.document.path)).to.equal(true);
    });

    it('sin archivo → 400 FILE_REQUIRED', async () => {
      const res = await api.post(`/api/users/${user._id}/documents`).field('documentType', 'IDENTIFICATION');
      expectError(res, 400, 'FILE_REQUIRED');
      expect(res.body.error.details).to.deep.equal({ field: 'document' });
    });

    it('tipo de documento inválido → 400 INVALID_DOCUMENT_TYPE y no queda el archivo', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'PASAPORTE_FALSO')
        .attach('document', PDF, { filename: 'x.pdf', contentType: 'application/pdf' });
      expectError(res, 400, 'INVALID_DOCUMENT_TYPE');
      expect(res.body.error.details.allowed).to.include('IDENTIFICATION');
      expect(countFiles('users/documents')).to.equal(0);
    });

    it('licencia para un usuario que no es repartidor → 400 INVALID_DOCUMENT_TYPE', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'DRIVER_LICENSE')
        .attach('document', PDF, { filename: 'licencia.pdf', contentType: 'application/pdf' });
      expectError(res, 400, 'INVALID_DOCUMENT_TYPE');
    });

    it('usuario inexistente → 404 USER_NOT_FOUND y no queda el archivo', async () => {
      const res = await api
        .post(`/api/users/${NON_EXISTENT_ID}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('document', PDF, { filename: 'dni.pdf', contentType: 'application/pdf' });
      expectError(res, 404, 'USER_NOT_FOUND');
      expect(countFiles('users/documents')).to.equal(0);
    });

    it('tipo de archivo no permitido → 415 INVALID_FILE_TYPE', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('document', TXT, { filename: 'notas.txt', contentType: 'text/plain' });
      expectError(res, 415, 'INVALID_FILE_TYPE');
      expect(res.body.error.details.allowed).to.include('application/pdf');
    });

    it('extensión que no coincide con el tipo → 415 INVALID_FILE_TYPE', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('document', PDF, { filename: 'virus.exe', contentType: 'application/pdf' });
      expectError(res, 415, 'INVALID_FILE_TYPE');
    });

    it('archivo de más de 5 MB → 413 FILE_TOO_LARGE', async () => {
      const big = Buffer.alloc(5 * 1024 * 1024 + 1, 0x20);
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('document', big, { filename: 'grande.pdf', contentType: 'application/pdf' });
      expectError(res, 413, 'FILE_TOO_LARGE');
      expect(countFiles('users/documents')).to.equal(0);
    });

    it('archivo en un campo distinto al esperado → 400 UNEXPECTED_FILE_FIELD', async () => {
      const res = await api
        .post(`/api/users/${user._id}/documents`)
        .field('documentType', 'IDENTIFICATION')
        .attach('archivo', PDF, { filename: 'dni.pdf', contentType: 'application/pdf' });
      expectError(res, 400, 'UNEXPECTED_FILE_FIELD');
      expect(res.body.error.details).to.deep.equal({ received: 'archivo', expected: 'document' });
    });
  });

  describe('Comprobantes de pedidos y entregas', () => {
    it('POST /api/orders/:oid/receipts asocia el comprobante al pedido', async () => {
      const order = await createOrder(user._id);
      const res = await api
        .post(`/api/orders/${order._id}/receipts`)
        .attach('receipt', PDF, { filename: 'factura-0001.pdf', contentType: 'application/pdf' });

      expect(res.status).to.equal(201);
      expect(res.body.payload.order._id).to.equal(order._id);
      expect(res.body.payload.order.receipts).to.have.lengthOf(1);
      expect(res.body.payload.receipt).to.include({ originalName: 'factura-0001.pdf', documentType: 'ORDER_RECEIPT' });
      expect(res.body.payload.receipt.path).to.match(/^receipts\/orders\//);
      expect(fileExists(res.body.payload.receipt.path)).to.equal(true);
    });

    it('comprobante para un pedido inexistente → 404 ORDER_NOT_FOUND y no queda el archivo', async () => {
      const res = await api
        .post(`/api/orders/${NON_EXISTENT_ID}/receipts`)
        .attach('receipt', PDF, { filename: 'factura.pdf', contentType: 'application/pdf' });
      expectError(res, 404, 'ORDER_NOT_FOUND');
      expect(countFiles('receipts/orders')).to.equal(0);
    });

    it('comprobante sin archivo → 400 FILE_REQUIRED', async () => {
      const order = await createOrder(user._id);
      expectError(await api.post(`/api/orders/${order._id}/receipts`), 400, 'FILE_REQUIRED');
    });

    it('POST /api/deliveries/:did/receipts asocia el comprobante a la entrega', async () => {
      const order = await createOrder(user._id);
      const delivery = await DeliveryModel.create({ order: order._id, courier: courier._id, trackingCode: `SN-TEST-${Date.now()}`, estimatedAt: new Date() });
      const res = await api
        .post(`/api/deliveries/${delivery._id}/receipts`)
        .attach('receipt', PNG, { filename: 'remito-firmado.png', contentType: 'image/png' });

      expect(res.status).to.equal(201);
      expect(res.body.payload.delivery.receipts).to.have.lengthOf(1);
      expect(res.body.payload.receipt.path).to.match(/^receipts\/deliveries\//);
    });

    it('comprobante para una entrega inexistente → 404 DELIVERY_NOT_FOUND', async () => {
      const res = await api
        .post(`/api/deliveries/${NON_EXISTENT_ID}/receipts`)
        .attach('receipt', PNG, { filename: 'remito.png', contentType: 'image/png' });
      expectError(res, 404, 'DELIVERY_NOT_FOUND');
    });
  });
});
