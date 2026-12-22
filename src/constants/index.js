// Valores inmutables del dominio. Se usan siempre desde acá, nunca como strings sueltos.

export const USER_ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
  COURIER: 'COURIER', // repartidor
});

export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
});

export const ORDER_STATUS = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
});

export const ORDER_PRIORITY = Object.freeze({
  LOW: 'LOW',
  NORMAL: 'NORMAL',
  HIGH: 'HIGH',
  URGENT: 'URGENT',
});

export const DELIVERY_STATUS = Object.freeze({
  ASSIGNED: 'ASSIGNED',
  PICKED_UP: 'PICKED_UP',
  IN_TRANSIT: 'IN_TRANSIT',
  DELIVERED: 'DELIVERED',
  FAILED: 'FAILED',
});

// Qué estado de entrega corresponde a cada estado de pedido.
// Los pedidos PENDING o CANCELLED todavía no tienen entrega.
export const DELIVERY_STATUS_BY_ORDER = Object.freeze({
  [ORDER_STATUS.CONFIRMED]: [DELIVERY_STATUS.ASSIGNED],
  [ORDER_STATUS.IN_TRANSIT]: [DELIVERY_STATUS.PICKED_UP, DELIVERY_STATUS.IN_TRANSIT],
  [ORDER_STATUS.DELIVERED]: [DELIVERY_STATUS.DELIVERED],
});

// Transiciones de estado permitidas (lo que no está acá responde INVALID_*_STATUS).
export const ORDER_TRANSITIONS = Object.freeze({
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.IN_TRANSIT, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.IN_TRANSIT]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
});

export const DELIVERY_TRANSITIONS = Object.freeze({
  [DELIVERY_STATUS.ASSIGNED]: [DELIVERY_STATUS.PICKED_UP, DELIVERY_STATUS.FAILED],
  [DELIVERY_STATUS.PICKED_UP]: [DELIVERY_STATUS.IN_TRANSIT, DELIVERY_STATUS.FAILED],
  [DELIVERY_STATUS.IN_TRANSIT]: [DELIVERY_STATUS.DELIVERED, DELIVERY_STATUS.FAILED],
  [DELIVERY_STATUS.DELIVERED]: [],
  [DELIVERY_STATUS.FAILED]: [],
});

// Cuando cambia una entrega, el pedido acompaña.
export const ORDER_STATUS_BY_DELIVERY = Object.freeze({
  [DELIVERY_STATUS.PICKED_UP]: ORDER_STATUS.IN_TRANSIT,
  [DELIVERY_STATUS.IN_TRANSIT]: ORDER_STATUS.IN_TRANSIT,
  [DELIVERY_STATUS.DELIVERED]: ORDER_STATUS.DELIVERED,
});

export const MOCK_LIMITS = Object.freeze({
  DEFAULT_QTY: 5,
  MAX_QTY: 100,
});

export const MOCK_COLLECTIONS = Object.freeze({
  USERS: 'usuarios',
  COURIERS: 'repartidores',
  ORDERS: 'pedidos',
  DELIVERIES: 'entregas',
});

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
});

// ---------- Archivos (Módulo 7) ----------

// Tipos de documento de usuario y la subcarpeta donde se guarda cada uno.
export const USER_DOCUMENT_TYPES = Object.freeze({
  IDENTIFICATION: 'IDENTIFICATION', // DNI / documento de identidad
  PROOF_OF_ADDRESS: 'PROOF_OF_ADDRESS', // comprobante de domicilio
  DRIVER_LICENSE: 'DRIVER_LICENSE', // licencia de conducir (repartidores)
  VEHICLE_INSURANCE: 'VEHICLE_INSURANCE', // seguro del vehículo (repartidores)
});

export const UPLOAD_FOLDERS = Object.freeze({
  [USER_DOCUMENT_TYPES.IDENTIFICATION]: 'users/documents',
  [USER_DOCUMENT_TYPES.PROOF_OF_ADDRESS]: 'users/documents',
  [USER_DOCUMENT_TYPES.DRIVER_LICENSE]: 'users/licenses',
  [USER_DOCUMENT_TYPES.VEHICLE_INSURANCE]: 'users/licenses',
  ORDER_RECEIPT: 'receipts/orders',
  DELIVERY_RECEIPT: 'receipts/deliveries',
});

export const UPLOAD_FIELDS = Object.freeze({
  USER_DOCUMENT: 'document',
  RECEIPT: 'receipt',
});

export const UPLOAD_LIMITS = Object.freeze({
  MAX_FILE_SIZE_MB: 5,
  ALLOWED_MIME_TYPES: Object.freeze({
    'application/pdf': ['.pdf'],
    'image/jpeg': ['.jpg', '.jpeg'],
    'image/png': ['.png'],
    'image/webp': ['.webp'],
  }),
});
