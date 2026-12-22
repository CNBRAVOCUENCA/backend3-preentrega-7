import * as orderService from '../services/order.service.js';
import { HTTP_STATUS } from '../constants/index.js';

// Los controllers no arman errores: todo lo que falla va a next() y lo responde el middleware global.
const handle = (fn, status = HTTP_STATUS.OK) => async (req, res, next) => {
  try {
    res.status(status).json({ status: 'success', payload: await fn(req) });
  } catch (error) {
    next(error);
  }
};

class OrderController {
  getAll = handle((req) => orderService.listOrders(req.query));
  getById = handle((req) => orderService.getOrder(req.params.oid));
  create = handle((req) => orderService.createOrder(req.body), HTTP_STATUS.CREATED);
  changeStatus = handle((req) => orderService.changeOrderStatus(req.params.oid, req.body?.status));
}

export const orderController = new OrderController();
