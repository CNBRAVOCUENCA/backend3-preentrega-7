import { productRepository } from '../repositories/product.repository.js';
import { PRODUCT_STATUS } from '../constants/index.js';
import { ValidationError, ProductNotFoundError, DuplicateSkuError, EmptyUpdateError } from '../errors/index.js';
import { assertValidId } from '../utils/validators.js';

// Lógica de negocio de productos. No conoce Express (req/res) ni Mongoose directamente.

const EDITABLE_FIELDS = ['title', 'description', 'sku', 'price', 'stock', 'weightKg'];
const pick = (body = {}) => Object.fromEntries(Object.entries(body).filter(([k]) => EDITABLE_FIELDS.includes(k)));

// Regla de negocio: el estado se deriva del stock, no se manda desde el cliente.
const statusFromStock = (stock) => (stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK);

const validate = (data, { partial }) => {
  if (!partial || 'title' in data) {
    if (!data.title || !String(data.title).trim()) throw new ValidationError('title es obligatorio', { field: 'title' });
  }
  if (!partial || 'sku' in data) {
    if (!data.sku || !String(data.sku).trim()) throw new ValidationError('sku es obligatorio', { field: 'sku' });
  }
  if (!partial || 'price' in data) {
    const price = Number(data.price);
    if (data.price === undefined || Number.isNaN(price) || price < 0) {
      throw new ValidationError('price debe ser un número mayor o igual a 0', { field: 'price' });
    }
    data.price = price;
  }
  if ('stock' in data) {
    const stock = Number(data.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new ValidationError('stock debe ser un entero mayor o igual a 0', { field: 'stock' });
    }
    data.stock = stock;
  } else if (!partial) {
    data.stock = 0;
  }
  return data;
};

// Por defecto solo se listan productos con stock; ?includeOutOfStock=true trae todos.
export const listProducts = ({ includeOutOfStock } = {}) => {
  const filter = includeOutOfStock === 'true' ? {} : { status: PRODUCT_STATUS.AVAILABLE };
  return productRepository.getAll(filter);
};

export const getProduct = async (id) => {
  assertValidId(id, 'producto');
  const product = await productRepository.getById(id);
  if (!product) throw new ProductNotFoundError(id);
  return product;
};

export const createProduct = async (body) => {
  const data = validate(pick(body), { partial: false });
  if (await productRepository.getBySku(data.sku)) {
    throw new DuplicateSkuError(String(data.sku).toUpperCase());
  }
  return productRepository.create({ ...data, status: statusFromStock(data.stock) });
};

export const updateProduct = async (id, body) => {
  await getProduct(id);
  const data = validate(pick(body), { partial: true });
  if (Object.keys(data).length === 0) throw new EmptyUpdateError();
  if (data.sku) {
    const existing = await productRepository.getBySku(data.sku);
    if (existing && String(existing._id) !== String(id)) {
      throw new DuplicateSkuError(String(data.sku).toUpperCase());
    }
  }
  if ('stock' in data) data.status = statusFromStock(data.stock);
  return productRepository.update(id, data);
};

export const deleteProduct = async (id) => {
  await getProduct(id);
  await productRepository.softDelete(id);
};
