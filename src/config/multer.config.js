import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import config from './env.config.js';
import { logger } from './logger.config.js';
import { UPLOAD_FIELDS, UPLOAD_FOLDERS, UPLOAD_LIMITS } from '../constants/index.js';
import { FileRequiredError, InvalidFileTypeError, FileTooLargeError, UnexpectedFileFieldError, FileSaveError } from '../errors/index.js';

// Configuración centralizada de Multer: dónde se guarda, cómo se nombra, qué tipos se aceptan,
// tamaño máximo y traducción de los errores de carga al sistema de errores del proyecto.
// Los routers solo usan los middlewares que se exportan al final.

export const UPLOAD_ROOT = path.resolve(config.uploadDir);
const MAX_BYTES = UPLOAD_LIMITS.MAX_FILE_SIZE_MB * 1024 * 1024;
const ALLOWED = UPLOAD_LIMITS.ALLOWED_MIME_TYPES;

// Nombre generado: <fecha>-<aleatorio>.<ext>, así nunca se pisan archivos ni se usan nombres del cliente.
const generateName = (originalName) =>
  `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${path.extname(originalName).toLowerCase()}`;

const storageFor = (folder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      // La carpeta se decide por request (por ejemplo, según el tipo de documento) o es fija.
      const subfolder = typeof folder === 'function' ? folder(req) : folder;
      const dir = path.join(UPLOAD_ROOT, subfolder);
      fs.mkdir(dir, { recursive: true }, (error) => cb(error, dir));
    },
    filename: (req, file, cb) => cb(null, generateName(file.originalname)),
  });

// Tipo permitido = mimetype en la lista blanca Y extensión que corresponde a ese mimetype.
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED[file.mimetype]?.includes(ext)) {
    logger.warning(`Intento de subir un tipo no permitido: ${file.originalname} (${file.mimetype})`);
    return cb(new InvalidFileTypeError(file.mimetype, file.originalname, Object.keys(ALLOWED)));
  }
  return cb(null, true);
};

// Envuelve multer para que cualquier falla de carga termine en el middleware global con el formato del proyecto.
const buildUploader = (field, folder) => {
  const upload = multer({
    storage: storageFor(folder),
    fileFilter,
    limits: { fileSize: MAX_BYTES, files: 1 },
  }).single(field);

  return (req, res, next) =>
    upload(req, res, (error) => {
      if (error) {
        if (error instanceof multer.MulterError) {
          if (error.code === 'LIMIT_FILE_SIZE') return next(new FileTooLargeError(UPLOAD_LIMITS.MAX_FILE_SIZE_MB));
          if (error.code === 'LIMIT_UNEXPECTED_FILE' || error.code === 'LIMIT_FILE_COUNT') {
            return next(new UnexpectedFileFieldError(error.field, field));
          }
        }
        if (error.status) return next(error); // ya es un AppError (tipo inválido)
        logger.error(`Error al guardar el archivo: ${error.message}`);
        return next(new FileSaveError(error));
      }
      if (!req.file) return next(new FileRequiredError(field));
      return next();
    });
};

// Documentos de usuario: la subcarpeta depende de documentType (DNI → users/documents, licencias → users/licenses).
// Si el tipo no es válido se guarda en users/documents y el service lo rechaza (y borra el archivo).
export const uploadUserDocument = buildUploader(
  UPLOAD_FIELDS.USER_DOCUMENT,
  (req) => UPLOAD_FOLDERS[req.body?.documentType] ?? 'users/documents'
);
export const uploadOrderReceipt = buildUploader(UPLOAD_FIELDS.RECEIPT, UPLOAD_FOLDERS.ORDER_RECEIPT);
export const uploadDeliveryReceipt = buildUploader(UPLOAD_FIELDS.RECEIPT, UPLOAD_FOLDERS.DELIVERY_RECEIPT);

// Metadatos que se guardan en MongoDB (nunca el archivo).
export const toFileMetadata = (file, extra = {}) => ({
  originalName: file.originalname,
  fileName: file.filename,
  path: path.relative(UPLOAD_ROOT, file.path).split(path.sep).join('/'),
  mimeType: file.mimetype,
  size: file.size,
  uploadedAt: new Date(),
  ...extra,
});

// Si el campo documentType llegó DESPUÉS del archivo en el form-data, Multer no lo conocía al guardar.
// En ese caso el archivo se mueve a la subcarpeta que le corresponde antes de registrar los metadatos.
export const ensureFolder = async (file, subfolder) => {
  const dir = path.join(UPLOAD_ROOT, subfolder);
  if (path.resolve(file.destination) === dir) return file;
  await fs.promises.mkdir(dir, { recursive: true });
  const target = path.join(dir, file.filename);
  await fs.promises.rename(file.path, target);
  return Object.assign(file, { destination: dir, path: target });
};

// Borra un archivo que no se pudo asociar a su entidad (para no dejar archivos huérfanos).
export const removeUploadedFile = async (file) => {
  if (!file?.path) return;
  await fs.promises.unlink(file.path).catch(() => {});
};
