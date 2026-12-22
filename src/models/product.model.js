import mongoose from 'mongoose';
import { PRODUCT_STATUS } from '../constants/index.js';

// El modelo solo define el esquema. Nada de lógica de negocio acá.
const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    sku: { type: String, required: true, unique: true, trim: true, uppercase: true },
    price: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    weightKg: { type: Number, min: 0, default: 0 },
    status: { type: String, enum: Object.values(PRODUCT_STATUS), default: PRODUCT_STATUS.AVAILABLE },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const ProductModel = mongoose.model('Product', productSchema);
