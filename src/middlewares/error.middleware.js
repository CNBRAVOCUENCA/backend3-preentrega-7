import { HTTP_STATUS } from '../constants/index.js';

export const notFound = (req, res) => {
  res.status(HTTP_STATUS.NOT_FOUND).json({ status: 'error', message: `Ruta no encontrada: ${req.method} ${req.originalUrl}` });
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({ status: 'error', message: 'El body no es un JSON válido' });
  }
  if (err.name === 'ValidationError') {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({ status: 'error', message: err.message });
  }
  const status = err.status || HTTP_STATUS.INTERNAL_ERROR;
  if (status === HTTP_STATUS.INTERNAL_ERROR) console.error(err);
  return res.status(status).json({
    status: 'error',
    message: status === HTTP_STATUS.INTERNAL_ERROR ? 'Error interno del servidor' : err.message,
  });
};
