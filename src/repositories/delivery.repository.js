import { DeliveryModel } from '../models/delivery.model.js';

const PUBLIC_PROJECTION = { __v: 0, isMock: 0 };

class DeliveryRepository {
  getAll(filter = {}) {
    return DeliveryModel.find(filter, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  getById(id) {
    return DeliveryModel.findById(id, PUBLIC_PROJECTION).lean();
  }

  async create(data) {
    const doc = await DeliveryModel.create(data);
    return this.getById(doc._id);
  }

  update(id, data) {
    return DeliveryModel.findByIdAndUpdate(id, data, { new: true, runValidators: true, projection: PUBLIC_PROJECTION }).lean();
  }

  getByOrder(orderId) {
    return DeliveryModel.findOne({ order: orderId }, PUBLIC_PROJECTION).lean();
  }

  async insertMany(deliveries) {
    const docs = await DeliveryModel.insertMany(deliveries, { ordered: true });
    return docs.map((d) => d._id);
  }

  // Agrega los metadatos de un archivo a la entidad y devuelve la entidad actualizada.
  addFile(id, metadata) {
    return DeliveryModel.findOneAndUpdate({ _id: id }, { $push: { receipts: metadata } }, { new: true, projection: PUBLIC_PROJECTION }).lean();
  }

  deleteByIds(ids) {
    return DeliveryModel.deleteMany({ _id: { $in: ids } }).then((res) => res.deletedCount);
  }

  deleteMocks() {
    return DeliveryModel.deleteMany({ isMock: true }).then((r) => r.deletedCount);
  }
}

export const deliveryRepository = new DeliveryRepository();
