// Hooks globales de Mocha (root hooks): preparan una base de datos SOLO para testing.
// - Por defecto levantan una MongoDB temporal en memoria con mongodb-memory-server (no toca la base de desarrollo).
// - Si se define MONGODB_URI_TEST, se usa esa base (por ejemplo, una base "shipnow_test" en Atlas).
// La app de Express se importa en cada test sin abrir ningún puerto (supertest se encarga).
import fs from 'node:fs';
import mongoose from 'mongoose';
import { UPLOAD_ROOT } from '../src/config/index.js';

let memoryServer;

export const mochaHooks = {
  async beforeAll() {
    this.timeout(120000); // la primera vez mongodb-memory-server descarga el binario de MongoDB
    let uri = process.env.MONGODB_URI_TEST;
    if (!uri) {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri('shipnow_test');
    }
    if (!/test/i.test(uri) && !memoryServer) {
      throw new Error('Por seguridad, la base de testing tiene que tener "test" en el nombre (ej: shipnow_test)');
    }
    await mongoose.connect(uri);
  },

  async afterAll() {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
    if (memoryServer) await memoryServer.stop();
    // Los archivos subidos durante los tests se borran (carpeta temporal definida en .env.test).
    await fs.promises.rm(UPLOAD_ROOT, { recursive: true, force: true });
  },
};
