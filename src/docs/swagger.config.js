import path from 'node:path';
import { fileURLToPath } from 'node:url';
import swaggerJsdoc from 'swagger-jsdoc';
import config from '../config/index.js';
import { components } from './components.js';

// Configuración de Swagger separada de las rutas: la documentación de cada módulo
// vive en docs/paths/*.yaml y los schemas reutilizables en docs/components.js.
const dirname = path.dirname(fileURLToPath(import.meta.url));

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'ShipNow API',
    version: '1.0.0',
    description:
      'API REST de **ShipNow**, una plataforma de logística: usuarios (clientes y repartidores), productos, pedidos y entregas.\n\n' +
      'Propósito: gestionar el ciclo completo de un envío, desde que se crea el pedido hasta que se entrega, ' +
      'con datos de prueba generados por el módulo de mocks.\n\n' +
      'Todas las respuestas de error tienen la misma estructura (`ErrorResponse`) y un `code` estable del diccionario de errores. ' +
      'La API no requiere autenticación.',
    contact: { name: 'Carolina Bravo' },
  },
  servers: [{ url: `http://localhost:${config.port || 8080}/api`, description: 'Servidor local' }],
  tags: [
    { name: 'Users', description: 'Clientes, administradores y repartidores' },
    { name: 'Products', description: 'Catálogo de productos (stock y estado)' },
    { name: 'Orders', description: 'Pedidos: creación, consulta y cambios de estado' },
    { name: 'Deliveries', description: 'Entregas asociadas a pedidos y repartidores' },
    { name: 'Mocks', description: 'Generación y carga de datos de prueba con Faker' },
    { name: 'Files', description: 'Carga de documentos de usuarios y comprobantes de pedidos y entregas (multipart/form-data, Multer)' },
    { name: 'Logger', description: 'Herramienta interna para verificar el logging (no es funcionalidad de negocio)' },
    { name: 'Health', description: 'Estado del servidor' },
  ],
  components,
};

export const swaggerSpec = swaggerJsdoc({
  definition,
  apis: [path.join(dirname, 'paths', '*.yaml')],
});

export const swaggerUiOptions = {
  customSiteTitle: 'ShipNow API · Docs',
  swaggerOptions: { docExpansion: 'none', tagsSorter: 'alpha', operationsSorter: 'method' },
};
