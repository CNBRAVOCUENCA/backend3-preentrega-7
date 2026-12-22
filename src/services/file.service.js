import { userRepository } from '../repositories/user.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { deliveryRepository } from '../repositories/delivery.repository.js';
import { USER_DOCUMENT_TYPES, USER_ROLES, UPLOAD_FOLDERS } from '../constants/index.js';
import { InvalidDocumentTypeError, UserNotFoundError, OrderNotFoundError, DeliveryNotFoundError, FileSaveError, AppError } from '../errors/index.js';
import { assertValidId } from '../utils/validators.js';
import { logger, toFileMetadata, removeUploadedFile, ensureFolder } from '../config/index.js';

const COURIER_ONLY = [USER_DOCUMENT_TYPES.DRIVER_LICENSE, USER_DOCUMENT_TYPES.VEHICLE_INSURANCE];

// Si algo falla después de que Multer guardó el archivo, se borra: no quedan archivos sin entidad.
const withCleanup = async (file, fn) => {
  try {
    return await fn();
  } catch (error) {
    await removeUploadedFile(file);
    if (error instanceof AppError) throw error;
    logger.error(`Error al registrar el archivo ${file?.originalname}: ${error.message}`);
    throw new FileSaveError(error);
  }
};

export const uploadUserDocument = (userId, documentType, file) =>
  withCleanup(file, async () => {
    const allowed = Object.values(USER_DOCUMENT_TYPES);
    if (!allowed.includes(documentType)) throw new InvalidDocumentTypeError(documentType, allowed);

    assertValidId(userId, 'usuario');
    const user = await userRepository.getById(userId);
    if (!user) throw new UserNotFoundError(userId);

    if (COURIER_ONLY.includes(documentType) && user.role !== USER_ROLES.COURIER) {
      throw new InvalidDocumentTypeError(documentType, allowed.filter((t) => !COURIER_ONLY.includes(t)));
    }

    await ensureFolder(file, UPLOAD_FOLDERS[documentType]);
    const metadata = toFileMetadata(file, { documentType });
    const updated = await userRepository.addFile(userId, metadata);
    logger.info(`Documento ${documentType} subido para el usuario ${userId}: ${metadata.path} (${metadata.size} bytes)`);
    return { user: updated, document: updated.documents.at(-1) };
  });

export const listUserDocuments = async (userId) => {
  assertValidId(userId, 'usuario');
  const user = await userRepository.getById(userId);
  if (!user) throw new UserNotFoundError(userId);
  return user.documents ?? [];
};

export const uploadOrderReceipt = (orderId, file) =>
  withCleanup(file, async () => {
    assertValidId(orderId, 'pedido');
    if (!(await orderRepository.getById(orderId))) throw new OrderNotFoundError(orderId);
    const metadata = toFileMetadata(file, { documentType: 'ORDER_RECEIPT' });
    const updated = await orderRepository.addFile(orderId, metadata);
    logger.info(`Comprobante asociado al pedido ${orderId}: ${metadata.path}`);
    return { order: updated, receipt: updated.receipts.at(-1) };
  });

export const uploadDeliveryReceipt = (deliveryId, file) =>
  withCleanup(file, async () => {
    assertValidId(deliveryId, 'entrega');
    if (!(await deliveryRepository.getById(deliveryId))) throw new DeliveryNotFoundError(deliveryId);
    const metadata = toFileMetadata(file, { documentType: 'DELIVERY_RECEIPT' });
    const updated = await deliveryRepository.addFile(deliveryId, metadata);
    logger.info(`Comprobante de entrega asociado a la entrega ${deliveryId}: ${metadata.path}`);
    return { delivery: updated, receipt: updated.receipts.at(-1) };
  });
