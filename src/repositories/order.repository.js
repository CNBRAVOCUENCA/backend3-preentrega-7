import { OrderModel } from '../models/order.model.js';

const PUBLIC_PROJECTION = { __v: 0, isMock: 0 };

class OrderRepository {
  getAll(filter = {}) {
    return OrderModel.find(filter, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  getById(id) {
    return OrderModel.findById(id, PUBLIC_PROJECTION).lean();
  }

  async create(data) {
    const doc = await OrderModel.create(data);
    return this.getById(doc._id);
  }

  update(id, data) {
    return OrderModel.findByIdAndUpdate(id, data, { new: true, runValidators: true, projection: PUBLIC_PROJECTION }).lean();
  }

  async insertMany(orders) {
    const docs = await OrderModel.insertMany(orders, { ordered: true });
    return docs.map((d) => d._id);
  }

  // Agrega los metadatos de un archivo a la entidad y devuelve la entidad actualizada.
  addFile(id, metadata) {
    return OrderModel.findOneAndUpdate({ _id: id }, { $push: { receipts: metadata } }, { new: true, projection: PUBLIC_PROJECTION }).lean();
  }

  deleteByIds(ids) {
    return OrderModel.deleteMany({ _id: { $in: ids } }).then((res) => res.deletedCount);
  }

  deleteMocks() {
    return OrderModel.deleteMany({ isMock: true }).then((r) => r.deletedCount);
  }
}

export const orderRepository = new OrderRepository();
