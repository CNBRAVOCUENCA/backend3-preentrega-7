// Diccionario de errores de ShipNow: cada error esperado tiene un código estable,
// su status HTTP y un mensaje por defecto. El cliente puede apoyarse en "code".
export const ERRORS = Object.freeze({
  // 400 · datos inválidos
  VALIDATION_ERROR: { status: 400, message: 'Los datos enviados no son válidos' },
  INVALID_JSON: { status: 400, message: 'El body no es un JSON válido' },
  INVALID_ID: { status: 400, message: 'El id no tiene un formato válido' },
  INVALID_MOCK_QUANTITY: { status: 400, message: 'La cantidad de mocks no es válida' },
  INVALID_MOCK_COLLECTION: { status: 400, message: 'La colección de mocks no existe' },
  EMPTY_UPDATE: { status: 400, message: 'No se enviaron campos para actualizar' },
  FILE_REQUIRED: { status: 400, message: 'Falta el archivo' },
  INVALID_FILE_TYPE: { status: 415, message: 'Tipo de archivo no permitido' },
  FILE_TOO_LARGE: { status: 413, message: 'El archivo supera el tamaño máximo permitido' },
  UNEXPECTED_FILE_FIELD: { status: 400, message: 'El campo del archivo no es el esperado' },
  INVALID_DOCUMENT_TYPE: { status: 400, message: 'Tipo de documento inválido' },

  // 404 · no encontrado
  ROUTE_NOT_FOUND: { status: 404, message: 'La ruta solicitada no existe' },
  USER_NOT_FOUND: { status: 404, message: 'Usuario no encontrado' },
  PRODUCT_NOT_FOUND: { status: 404, message: 'Producto no encontrado' },
  ORDER_NOT_FOUND: { status: 404, message: 'Pedido no encontrado' },
  DELIVERY_NOT_FOUND: { status: 404, message: 'Entrega no encontrada' },

  // 409 · conflicto con el estado actual
  EMAIL_ALREADY_EXISTS: { status: 409, message: 'El email ya está registrado' },
  DUPLICATE_SKU: { status: 409, message: 'Ya existe un producto con ese SKU' },
  DUPLICATE_KEY: { status: 409, message: 'Ya existe un registro con ese valor único' },
  INVALID_ORDER_STATUS: { status: 409, message: 'Transición de estado de pedido no permitida' },
  INVALID_DELIVERY_STATUS: { status: 409, message: 'Transición de estado de entrega no permitida' },

  // 5xx · fallas del servidor
  FILE_SAVE_FAILED: { status: 500, message: 'No se pudo guardar el archivo' },
  MOCK_SEED_FAILED: { status: 500, message: 'Falló la carga de datos de prueba en MongoDB' },
  DATABASE_ERROR: { status: 503, message: 'La base de datos no está disponible' },
  INTERNAL_ERROR: { status: 500, message: 'Error interno del servidor' },
});
