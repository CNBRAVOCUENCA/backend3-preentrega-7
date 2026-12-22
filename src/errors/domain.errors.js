import { AppError } from './app.error.js';

// Errores personalizados que representan casos del dominio de ShipNow.
// Los services los lanzan; el middleware global los transforma en la respuesta HTTP.

export class ValidationError extends AppError {
  constructor(message, details) {
    super('VALIDATION_ERROR', message, details);
  }
}

export class InvalidIdError extends AppError {
  constructor(entity, id) {
    super('INVALID_ID', `El id de ${entity} no tiene un formato válido`, { id });
  }
}

export class EmptyUpdateError extends AppError {
  constructor() {
    super('EMPTY_UPDATE');
  }
}

export class UserNotFoundError extends AppError {
  constructor(id) {
    super('USER_NOT_FOUND', undefined, id ? { id } : undefined);
  }
}

export class ProductNotFoundError extends AppError {
  constructor(id) {
    super('PRODUCT_NOT_FOUND', undefined, id ? { id } : undefined);
  }
}

export class OrderNotFoundError extends AppError {
  constructor(id) {
    super('ORDER_NOT_FOUND', undefined, id ? { id } : undefined);
  }
}

export class DeliveryNotFoundError extends AppError {
  constructor(id) {
    super('DELIVERY_NOT_FOUND', undefined, id ? { id } : undefined);
  }
}

export class EmailAlreadyExistsError extends AppError {
  constructor(email) {
    super('EMAIL_ALREADY_EXISTS', undefined, { email });
  }
}

export class DuplicateSkuError extends AppError {
  constructor(sku) {
    super('DUPLICATE_SKU', `Ya existe un producto con SKU ${sku}`, { sku });
  }
}

export class InvalidOrderStatusError extends AppError {
  constructor(from, to, allowed) {
    super('INVALID_ORDER_STATUS', `Un pedido ${from} no puede pasar a ${to}`, { from, to, allowed });
  }
}

export class InvalidDeliveryStatusError extends AppError {
  constructor(from, to, allowed) {
    super('INVALID_DELIVERY_STATUS', `Una entrega ${from} no puede pasar a ${to}`, { from, to, allowed });
  }
}

export class InvalidMockQuantityError extends AppError {
  constructor(param, value, max) {
    const reason = Number(value) < 0 ? 'no puede ser negativa' : `debe ser un entero entre 1 y ${max}`;
    super('INVALID_MOCK_QUANTITY', `La cantidad "${param}" ${reason}`, { param, value, min: 1, max });
  }
}

export class InvalidMockCollectionError extends AppError {
  constructor(value, allowed) {
    super('INVALID_MOCK_COLLECTION', `La colección "${value}" no existe`, { value, allowed });
  }
}

export class MockSeedError extends AppError {
  constructor(cause) {
    super('MOCK_SEED_FAILED', undefined, { cause: cause?.message });
  }
}
