import { DeliveryModel } from '../models/delivery.model.js';

const PUBLIC_PROJECTION = { __v: 0, isMock: 0 };

class DeliveryRepository {
  getAll(filter = {}) {
    return DeliveryModel.find(filter, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  async insertMany(deliveries) {
    const docs = await DeliveryModel.insertMany(deliveries, { ordered: true });
    return docs.map((d) => d._id);
  }

  deleteMocks() {
    return DeliveryModel.deleteMany({ isMock: true }).then((r) => r.deletedCount);
  }
}

export const deliveryRepository = new DeliveryRepository();
