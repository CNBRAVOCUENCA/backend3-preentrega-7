import * as deliveryService from '../services/delivery.service.js';
import { HTTP_STATUS } from '../constants/index.js';

const handle = (fn, status = HTTP_STATUS.OK) => async (req, res, next) => {
  try {
    res.status(status).json({ status: 'success', payload: await fn(req) });
  } catch (error) {
    next(error);
  }
};

class DeliveryController {
  getAll = handle((req) => deliveryService.listDeliveries(req.query));
  getById = handle((req) => deliveryService.getDelivery(req.params.did));
  changeStatus = handle((req) => deliveryService.changeDeliveryStatus(req.params.did, req.body?.status));
}

export const deliveryController = new DeliveryController();
