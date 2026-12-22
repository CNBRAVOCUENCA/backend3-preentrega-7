import { deliveryRepository } from '../repositories/delivery.repository.js';
import { orderRepository } from '../repositories/order.repository.js';
import { DELIVERY_STATUS, DELIVERY_TRANSITIONS, ORDER_STATUS_BY_DELIVERY } from '../constants/index.js';
import { ValidationError, DeliveryNotFoundError, InvalidDeliveryStatusError } from '../errors/index.js';
import { assertValidId } from '../utils/validators.js';
import { logger } from '../config/index.js';

export const listDeliveries = ({ status, courier } = {}) => {
  const filter = {};
  if (status) {
    if (!Object.values(DELIVERY_STATUS).includes(status)) {
      throw new ValidationError(`status debe ser uno de: ${Object.values(DELIVERY_STATUS).join(', ')}`, { field: 'status' });
    }
    filter.status = status;
  }
  if (courier) {
    assertValidId(courier, 'repartidor');
    filter.courier = courier;
  }
  return deliveryRepository.getAll(filter);
};

export const getDelivery = async (id) => {
  assertValidId(id, 'entrega');
  const delivery = await deliveryRepository.getById(id);
  if (!delivery) throw new DeliveryNotFoundError(id);
  return delivery;
};

// Cambia el estado de la entrega y sincroniza el estado del pedido asociado.
export const changeDeliveryStatus = async (id, newStatus) => {
  if (!Object.values(DELIVERY_STATUS).includes(newStatus)) {
    throw new ValidationError(`status debe ser uno de: ${Object.values(DELIVERY_STATUS).join(', ')}`, { field: 'status' });
  }
  const delivery = await getDelivery(id);
  const allowed = DELIVERY_TRANSITIONS[delivery.status];
  if (!allowed.includes(newStatus)) throw new InvalidDeliveryStatusError(delivery.status, newStatus, allowed);

  const changes = { status: newStatus };
  if (newStatus === DELIVERY_STATUS.DELIVERED) changes.deliveredAt = new Date();
  const updated = await deliveryRepository.update(id, changes);

  const orderStatus = ORDER_STATUS_BY_DELIVERY[newStatus];
  if (orderStatus) await orderRepository.update(delivery.order, { status: orderStatus });
  if (newStatus === DELIVERY_STATUS.FAILED) logger.warning(`Entrega ${id} marcada como FAILED`);
  else logger.info(`Entrega ${id}: ${delivery.status} → ${newStatus}`);
  return updated;
};
