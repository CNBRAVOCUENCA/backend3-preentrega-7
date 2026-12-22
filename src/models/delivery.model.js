import mongoose from 'mongoose';
import { fileMetadataSchema } from './file-metadata.schema.js';
import { DELIVERY_STATUS } from '../constants/index.js';

const deliverySchema = new mongoose.Schema(
  {
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
    courier: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    status: { type: String, enum: Object.values(DELIVERY_STATUS), default: DELIVERY_STATUS.ASSIGNED },
    trackingCode: { type: String, required: true, unique: true },
    estimatedAt: { type: Date, required: true },
    deliveredAt: { type: Date, default: null },
    // Comprobantes de entrega (remito firmado, foto): solo metadatos
    receipts: { type: [fileMetadataSchema], default: [] },
    isMock: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const DeliveryModel = mongoose.model('Delivery', deliverySchema);
