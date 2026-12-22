import { USER_ROLES, ORDER_STATUS, ORDER_PRIORITY, DELIVERY_STATUS, PRODUCT_STATUS, MOCK_LIMITS, MOCK_COLLECTIONS, USER_DOCUMENT_TYPES, UPLOAD_LIMITS } from '../constants/index.js';
import { ERRORS } from '../errors/index.js';

const objectId = { type: 'string', pattern: '^[a-f\\d]{24}$', example: '6790a1b2c3d4e5f601234567' };
const timestamps = {
  createdAt: { type: 'string', format: 'date-time' },
  updatedAt: { type: 'string', format: 'date-time' },
};

const errorExample = (code, message, details, path = '/api/...', method = 'GET') => ({
  status: 'error',
  error: { code, message, ...(details && { details }), path, method, timestamp: '2027-01-23T16:00:00.000Z' },
});

const errorResponse = (description, examples) => ({
  description,
  content: {
    'application/json': {
      schema: { $ref: '#/components/schemas/ErrorResponse' },
      examples: Object.fromEntries(Object.entries(examples).map(([name, value]) => [name, { value }])),
    },
  },
});

export const components = {
  schemas: {
    ObjectId: objectId,
    User: {
      type: 'object',
      properties: {
        _id: objectId,
        first_name: { type: 'string', example: 'Ana' },
        last_name: { type: 'string', example: 'Pérez' },
        email: { type: 'string', format: 'email', example: 'ana.perez@mail.com' },
        phone: { type: 'string', example: '11 4567 8901' },
        role: { type: 'string', enum: Object.values(USER_ROLES), example: USER_ROLES.USER },
        active: { type: 'boolean', example: true },
        vehicle: { type: 'string', nullable: true, example: null, description: 'Solo para repartidores (COURIER)' },
        documents: { type: 'array', items: { $ref: '#/components/schemas/FileMetadata' } },
        ...timestamps,
      },
    },
    UserInput: {
      type: 'object',
      required: ['first_name', 'last_name', 'email'],
      properties: {
        first_name: { type: 'string', example: 'Ana' },
        last_name: { type: 'string', example: 'Pérez' },
        email: { type: 'string', format: 'email', example: 'ana.perez@mail.com' },
        phone: { type: 'string', example: '11 4567 8901' },
        role: { type: 'string', enum: Object.values(USER_ROLES), default: USER_ROLES.USER },
      },
    },
    Product: {
      type: 'object',
      properties: {
        _id: objectId,
        title: { type: 'string', example: 'Caja chica' },
        description: { type: 'string', example: 'Caja de cartón 20x20' },
        sku: { type: 'string', example: 'BX-01' },
        price: { type: 'number', example: 1500 },
        stock: { type: 'integer', example: 10 },
        weightKg: { type: 'number', example: 0.3 },
        status: { type: 'string', enum: Object.values(PRODUCT_STATUS), description: 'Se calcula a partir del stock' },
        ...timestamps,
      },
    },
    ProductInput: {
      type: 'object',
      required: ['title', 'sku', 'price'],
      properties: {
        title: { type: 'string', example: 'Caja chica' },
        description: { type: 'string', example: 'Caja de cartón 20x20' },
        sku: { type: 'string', example: 'bx-01' },
        price: { type: 'number', minimum: 0, example: 1500 },
        stock: { type: 'integer', minimum: 0, default: 0, example: 10 },
        weightKg: { type: 'number', minimum: 0, example: 0.3 },
      },
    },
    OrderItem: {
      type: 'object',
      required: ['description', 'quantity', 'unitPrice'],
      properties: {
        description: { type: 'string', example: 'Caja mediana' },
        quantity: { type: 'integer', minimum: 1, example: 2 },
        unitPrice: { type: 'number', minimum: 0, example: 12500 },
      },
    },
    Address: {
      type: 'object',
      required: ['street', 'city', 'province', 'zipCode'],
      properties: {
        street: { type: 'string', example: 'Av. Corrientes 1234' },
        city: { type: 'string', example: 'CABA' },
        province: { type: 'string', example: 'Buenos Aires' },
        zipCode: { type: 'string', example: '1043' },
      },
    },
    Order: {
      type: 'object',
      properties: {
        _id: objectId,
        user: { ...objectId, description: 'Cliente que hizo el pedido' },
        items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
        total: { type: 'number', example: 25000, description: 'Calculado por el servidor' },
        address: { $ref: '#/components/schemas/Address' },
        status: { type: 'string', enum: Object.values(ORDER_STATUS), example: ORDER_STATUS.PENDING },
        priority: { type: 'string', enum: Object.values(ORDER_PRIORITY), example: ORDER_PRIORITY.NORMAL },
        receipts: { type: 'array', items: { $ref: '#/components/schemas/FileMetadata' } },
        ...timestamps,
      },
    },
    OrderInput: {
      type: 'object',
      required: ['user', 'items', 'address'],
      properties: {
        user: objectId,
        items: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/OrderItem' } },
        address: { $ref: '#/components/schemas/Address' },
        priority: { type: 'string', enum: Object.values(ORDER_PRIORITY), default: ORDER_PRIORITY.NORMAL },
      },
    },
    Delivery: {
      type: 'object',
      properties: {
        _id: objectId,
        order: { ...objectId, description: 'Pedido entregado' },
        courier: { ...objectId, nullable: true, description: 'Repartidor (role COURIER)' },
        status: { type: 'string', enum: Object.values(DELIVERY_STATUS), example: DELIVERY_STATUS.ASSIGNED },
        trackingCode: { type: 'string', example: 'SN-7K2QX9' },
        estimatedAt: { type: 'string', format: 'date-time' },
        deliveredAt: { type: 'string', format: 'date-time', nullable: true },
        receipts: { type: 'array', items: { $ref: '#/components/schemas/FileMetadata' } },
        ...timestamps,
      },
    },
    StatusChange: {
      type: 'object',
      required: ['status'],
      properties: { status: { type: 'string', example: 'CONFIRMED' } },
    },
    SuccessResponse: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'success' },
        payload: { description: 'Recurso o lista de recursos' },
        message: { type: 'string', description: 'Solo en algunas operaciones (por ejemplo, borrados)' },
      },
    },
    MessageResponse: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'success' },
        message: { type: 'string', example: 'Usuario desactivado' },
      },
    },
    ErrorResponse: {
      type: 'object',
      required: ['status', 'error'],
      properties: {
        status: { type: 'string', example: 'error' },
        error: {
          type: 'object',
          required: ['code', 'message', 'path', 'method', 'timestamp'],
          properties: {
            code: { type: 'string', enum: Object.keys(ERRORS), example: 'ORDER_NOT_FOUND', description: 'Código estable del diccionario de errores' },
            message: { type: 'string', example: 'Pedido no encontrado' },
            details: { description: 'Datos extra del caso (campo inválido, valores permitidos, etc.). Solo aparece cuando aporta algo' },
            path: { type: 'string', example: '/api/orders/000000000000000000000000' },
            method: { type: 'string', example: 'GET' },
            timestamp: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    FileMetadata: {
      type: 'object',
      description: 'Metadatos de un archivo subido. El archivo queda en la carpeta uploads/ del servidor; en MongoDB solo se guarda esto.',
      properties: {
        _id: objectId,
        originalName: { type: 'string', example: 'dni-frente.pdf' },
        fileName: { type: 'string', example: '1768566000000-3f9a1c2b7d4e5f60.pdf', description: 'Nombre generado por el servidor' },
        path: { type: 'string', example: 'users/documents/1768566000000-3f9a1c2b7d4e5f60.pdf', description: 'Ruta relativa a la carpeta de uploads' },
        mimeType: { type: 'string', example: 'application/pdf' },
        size: { type: 'integer', example: 48213, description: 'Tamaño en bytes' },
        documentType: { type: 'string', example: 'IDENTIFICATION' },
        uploadedAt: { type: 'string', format: 'date-time' },
      },
    },
    MockSeedResult: {
      type: 'object',
      properties: {
        insertados: { type: 'integer', example: 10 },
        coleccion: { type: 'string', enum: Object.values(MOCK_COLLECTIONS), example: MOCK_COLLECTIONS.USERS },
        detalle: {
          type: 'object',
          properties: Object.fromEntries(Object.values(MOCK_COLLECTIONS).map((c) => [c, { type: 'integer' }])),
          example: { usuarios: 10, repartidores: 0, pedidos: 0, entregas: 0 },
        },
      },
    },
  },
  parameters: {
    MockQty: {
      name: 'qty',
      in: 'query',
      required: false,
      description: `Cantidad a generar. Entero entre 1 y ${MOCK_LIMITS.MAX_QTY} (por defecto ${MOCK_LIMITS.DEFAULT_QTY}). Negativos, cero, decimales o texto → 400 INVALID_MOCK_QUANTITY`,
      schema: { type: 'integer', minimum: 1, maximum: MOCK_LIMITS.MAX_QTY, default: MOCK_LIMITS.DEFAULT_QTY },
    },
  },
  responses: {
    BadRequest: errorResponse('Datos inválidos', {
      validation: errorExample('VALIDATION_ERROR', 'email es obligatorio', { field: 'email' }, '/api/users', 'POST'),
      invalidJson: errorExample('INVALID_JSON', 'El body no es un JSON válido', null, '/api/users', 'POST'),
    }),
    InvalidId: errorResponse('El id no tiene formato de ObjectId', {
      invalidId: errorExample('INVALID_ID', 'El id de pedido no tiene un formato válido', { id: 'abc' }, '/api/orders/abc'),
    }),
    UserNotFound: errorResponse('Usuario no encontrado', {
      notFound: errorExample('USER_NOT_FOUND', 'Usuario no encontrado', { id: '000000000000000000000000' }, '/api/users/000000000000000000000000'),
    }),
    ProductNotFound: errorResponse('Producto no encontrado', {
      notFound: errorExample('PRODUCT_NOT_FOUND', 'Producto no encontrado', { id: '000000000000000000000000' }, '/api/products/000000000000000000000000'),
    }),
    OrderNotFound: errorResponse('Pedido no encontrado', {
      notFound: errorExample('ORDER_NOT_FOUND', 'Pedido no encontrado', { id: '000000000000000000000000' }, '/api/orders/000000000000000000000000'),
    }),
    DeliveryNotFound: errorResponse('Entrega no encontrada', {
      notFound: errorExample('DELIVERY_NOT_FOUND', 'Entrega no encontrada', { id: '000000000000000000000000' }, '/api/deliveries/000000000000000000000000'),
    }),
    EmailConflict: errorResponse('El email ya está registrado', {
      duplicated: errorExample('EMAIL_ALREADY_EXISTS', 'El email ya está registrado', { email: 'ana.perez@mail.com' }, '/api/users', 'POST'),
    }),
    SkuConflict: errorResponse('El SKU ya existe', {
      duplicated: errorExample('DUPLICATE_SKU', 'Ya existe un producto con SKU BX-01', { sku: 'BX-01' }, '/api/products', 'POST'),
    }),
    InvalidOrderStatus: errorResponse('Transición de estado de pedido no permitida', {
      invalidTransition: errorExample('INVALID_ORDER_STATUS', 'Un pedido PENDING no puede pasar a DELIVERED',
        { from: 'PENDING', to: 'DELIVERED', allowed: ['CONFIRMED', 'CANCELLED'] }, '/api/orders/6790a1b2c3d4e5f601234567/status', 'PATCH'),
    }),
    InvalidDeliveryStatus: errorResponse('Transición de estado de entrega no permitida', {
      invalidTransition: errorExample('INVALID_DELIVERY_STATUS', 'Una entrega ASSIGNED no puede pasar a DELIVERED',
        { from: 'ASSIGNED', to: 'DELIVERED', allowed: ['PICKED_UP', 'FAILED'] }, '/api/deliveries/6790a1b2c3d4e5f601234567/status', 'PATCH'),
    }),
    InvalidMockQuantity: errorResponse('Cantidad de mocks inválida', {
      negative: errorExample('INVALID_MOCK_QUANTITY', 'La cantidad "qty" no puede ser negativa', { param: 'qty', value: '-5', min: 1, max: MOCK_LIMITS.MAX_QTY }, '/api/mocks/users?qty=-5'),
      outOfRange: errorExample('INVALID_MOCK_QUANTITY', `La cantidad "qty" debe ser un entero entre 1 y ${MOCK_LIMITS.MAX_QTY}`, { param: 'qty', value: '1000', min: 1, max: MOCK_LIMITS.MAX_QTY }, '/api/mocks/users?qty=1000'),
    }),
    InvalidMockRequest: errorResponse('Cantidad o colección inválida', {
      negative: errorExample('INVALID_MOCK_QUANTITY', 'La cantidad "qty" no puede ser negativa', { param: 'qty', value: -3, min: 1, max: MOCK_LIMITS.MAX_QTY }, '/api/mocks/seed', 'POST'),
      collection: errorExample('INVALID_MOCK_COLLECTION', 'La colección "gatos" no existe', { value: 'gatos', allowed: Object.values(MOCK_COLLECTIONS) }, '/api/mocks/seed', 'POST'),
    }),
    MockSeedFailed: errorResponse('Falló la carga en MongoDB (se deshace lo insertado en ese lote)', {
      seedFailed: errorExample('MOCK_SEED_FAILED', 'Falló la carga de datos de prueba en MongoDB', { cause: 'connection reset' }, '/api/mocks/seed', 'POST'),
    }),
    FileRequired: errorResponse('Falta el archivo', {
      fileRequired: errorExample('FILE_REQUIRED', 'Falta el archivo en el campo "document" (multipart/form-data)', { field: 'document' }, '/api/users/6790a1b2c3d4e5f601234567/documents', 'POST'),
      unexpectedField: errorExample('UNEXPECTED_FILE_FIELD', 'Se esperaba el archivo en el campo "document" y llegó en "archivo"', { received: 'archivo', expected: 'document' }, '/api/users/6790a1b2c3d4e5f601234567/documents', 'POST'),
    }),
    InvalidDocumentType: errorResponse('Falta archivo, campo incorrecto o tipo de documento inválido', {
      fileRequired: errorExample('FILE_REQUIRED', 'Falta el archivo en el campo "document" (multipart/form-data)', { field: 'document' }, '/api/users/6790a1b2c3d4e5f601234567/documents', 'POST'),
      unexpectedField: errorExample('UNEXPECTED_FILE_FIELD', 'Se esperaba el archivo en el campo "document" y llegó en "archivo"', { received: 'archivo', expected: 'document' }, '/api/users/6790a1b2c3d4e5f601234567/documents', 'POST'),
      invalidDocumentType: errorExample('INVALID_DOCUMENT_TYPE', 'El tipo de documento "PASAPORTE" no es válido', { value: 'PASAPORTE', allowed: Object.values(USER_DOCUMENT_TYPES) }, '/api/users/6790a1b2c3d4e5f601234567/documents', 'POST'),
    }),
    InvalidFileType: errorResponse('Tipo de archivo no permitido', {
      invalidType: errorExample('INVALID_FILE_TYPE', 'El tipo de archivo "text/plain" no está permitido', { file: 'notas.txt', mimetype: 'text/plain', allowed: Object.keys(UPLOAD_LIMITS.ALLOWED_MIME_TYPES) }, '/api/orders/6790a1b2c3d4e5f601234567/receipts', 'POST'),
    }),
    FileTooLarge: errorResponse(`El archivo supera ${UPLOAD_LIMITS.MAX_FILE_SIZE_MB} MB`, {
      tooLarge: errorExample('FILE_TOO_LARGE', `El archivo supera el máximo de ${UPLOAD_LIMITS.MAX_FILE_SIZE_MB} MB`, { maxSizeMB: UPLOAD_LIMITS.MAX_FILE_SIZE_MB }, '/api/orders/6790a1b2c3d4e5f601234567/receipts', 'POST'),
    }),
    FileSaveFailed: errorResponse('No se pudo guardar el archivo', {
      saveFailed: errorExample('FILE_SAVE_FAILED', 'No se pudo guardar el archivo', { cause: 'ENOSPC: no space left on device' }, '/api/orders/6790a1b2c3d4e5f601234567/receipts', 'POST'),
    }),
    InternalError: errorResponse('Error inesperado del servidor', {
      internal: errorExample('INTERNAL_ERROR', 'Error interno del servidor'),
    }),
  },
};
