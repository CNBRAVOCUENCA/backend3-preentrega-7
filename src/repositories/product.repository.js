import { ProductModel } from '../models/product.model.js';

// Único lugar que conoce Mongoose para productos.
// Encapsula el acceso: aplica filtros por defecto (no devuelve borrados) y una proyección limpia.
const DEFAULT_FILTER = { deleted: false };
const PUBLIC_PROJECTION = { deleted: 0, __v: 0 };

class ProductRepository {
  getAll(filter = {}) {
    return ProductModel.find({ ...DEFAULT_FILTER, ...filter }, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  getById(id) {
    return ProductModel.findOne({ _id: id, ...DEFAULT_FILTER }, PUBLIC_PROJECTION).lean();
  }

  getBySku(sku) {
    return ProductModel.findOne({ sku: String(sku).toUpperCase() }, PUBLIC_PROJECTION).lean();
  }

  async create(data) {
    const doc = await ProductModel.create(data);
    return this.getById(doc._id);
  }

  update(id, data) {
    return ProductModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, data, {
      new: true,
      runValidators: true,
      projection: PUBLIC_PROJECTION,
    }).lean();
  }

  // Borrado lógico: el producto queda en la base pero deja de aparecer.
  softDelete(id) {
    return ProductModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, { deleted: true }, { new: true }).lean();
  }
}

export const productRepository = new ProductRepository();
