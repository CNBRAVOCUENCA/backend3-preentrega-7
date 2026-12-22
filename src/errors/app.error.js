import { ERRORS } from './dictionary.js';

// Error base de la aplicación. Toma status y mensaje del diccionario a partir del código.
export class AppError extends Error {
  constructor(code, message, details) {
    const entry = ERRORS[code] ?? ERRORS.INTERNAL_ERROR;
    super(message ?? entry.message);
    this.name = this.constructor.name;
    this.code = ERRORS[code] ? code : 'INTERNAL_ERROR';
    this.status = entry.status;
    if (details !== undefined) this.details = details;
  }
}
