import * as mocksService from '../services/mocks.service.js';
import { HTTP_STATUS } from '../constants/index.js';

const handle = (fn, status = HTTP_STATUS.OK) => async (req, res, next) => {
  try {
    res.status(status).json(await fn(req));
  } catch (error) {
    next(error);
  }
};

class MocksController {
  users = handle((req) => mocksService.mockUsers(req.query.qty));
  couriers = handle((req) => mocksService.mockCouriers(req.query.qty));
  orders = handle((req) => mocksService.mockOrders(req.query.qty));
  deliveries = handle((req) => mocksService.mockDeliveries(req.query.qty));
  seed = handle((req) => mocksService.seedCollection(req.query.qty, req.query.coleccion), HTTP_STATUS.CREATED);
  seedAll = handle((req) => mocksService.seedAll(req.query), HTTP_STATUS.CREATED);
  clear = handle(() => mocksService.clearMocks());
}

export const mocksController = new MocksController();
