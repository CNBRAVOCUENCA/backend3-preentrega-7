import mongoose from 'mongoose';
import config, { logger } from '../config/index.js';
import { AppError, ERRORS } from '../errors/index.js';

// Traduce errores de librerías (Express, Mongoose, Mongo) a errores del diccionario.
const normalize = (err) => {
  if (err instanceof AppError) return err;
  if (err.type === 'entity.parse.failed') return new AppError('INVALID_JSON');
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError('VALIDATION_ERROR', undefined, details);
  }
  if (err instanceof mongoose.Error.CastError) return new AppError('INVALID_ID', undefined, { field: err.path, value: err.value });
  if (err.code === 11000) return new AppError('DUPLICATE_KEY', undefined, { fields: Object.keys(err.keyValue ?? {}) });
  if (err.name === 'MongoServerSelectionError' || err.name === 'MongoNetworkError') return new AppError('DATABASE_ERROR');
  return null; // error inesperado
};

// Rutas inexistentes: también pasan por el middleware global.
export const notFound = (req, res, next) => {
  next(new AppError('ROUTE_NOT_FOUND', `La ruta ${req.method} ${req.originalUrl} no existe`));
};

// Middleware global: es el ÚNICO lugar que arma respuestas de error.
// Estructura uniforme: { status, error: { code, message, details?, path, method, timestamp } }
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  const appError = normalize(err) ?? new AppError('INTERNAL_ERROR');
  const where = `${req.method} ${req.originalUrl}`;

  // Errores esperados (4xx, de negocio) → warning. Inesperados o del servidor (5xx) → error con stack.
  if (appError.status >= 500) {
    logger.error(`${appError.code} en ${where}: ${err.message}`, { stack: err.stack });
  } else {
    logger.warning(`${appError.code} en ${where}: ${appError.message}`, appError.details ? { details: appError.details } : {});
  }

  const body = {
    status: 'error',
    error: {
      code: appError.code,
      message: appError.message,
      ...(appError.details !== undefined && { details: appError.details }),
      path: req.originalUrl,
      method: req.method,
      timestamp: new Date().toISOString(),
    },
  };
  // En desarrollo se agrega el stack de los errores inesperados para depurar.
  if (appError.code === 'INTERNAL_ERROR' && config.nodeEnv === 'development') body.error.stack = err.stack;
  res.status(appError.status ?? ERRORS.INTERNAL_ERROR.status).json(body);
};
