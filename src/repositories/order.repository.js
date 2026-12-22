import { OrderModel } from '../models/order.model.js';

const PUBLIC_PROJECTION = { __v: 0, isMock: 0 };

class OrderRepository {
  getAll(filter = {}) {
    return OrderModel.find(filter, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  async insertMany(orders) {
    const docs = await OrderModel.insertMany(orders, { ordered: true });
    return docs.map((d) => d._id);
  }

  deleteMocks() {
    return OrderModel.deleteMany({ isMock: true }).then((r) => r.deletedCount);
  }
}

export const orderRepository = new OrderRepository();
