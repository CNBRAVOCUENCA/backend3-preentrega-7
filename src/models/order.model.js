import mongoose from 'mongoose';
import { fileMetadataSchema } from './file-metadata.schema.js';
import { ORDER_STATUS, ORDER_PRIORITY } from '../constants/index.js';

const itemSchema = new mongoose.Schema(
  {
    description: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    total: { type: Number, required: true, min: 0 },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      province: { type: String, required: true },
      zipCode: { type: String, required: true },
    },
    status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING },
    priority: { type: String, enum: Object.values(ORDER_PRIORITY), default: ORDER_PRIORITY.NORMAL },
    // Comprobantes del pedido (factura, pago): solo metadatos
    receipts: { type: [fileMetadataSchema], default: [] },
    isMock: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const OrderModel = mongoose.model('Order', orderSchema);
