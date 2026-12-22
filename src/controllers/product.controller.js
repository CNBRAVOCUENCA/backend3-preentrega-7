import * as productService from '../services/product.service.js';
import { HTTP_STATUS } from '../constants/index.js';

// Única puerta de entrada HTTP: lee req, llama al service y responde. No conoce Mongoose.
class ProductController {
  async getAll(req, res, next) {
    try {
      const products = await productService.listProducts(req.query);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: products });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const product = await productService.getProduct(req.params.pid);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: product });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const product = await productService.createProduct(req.body);
      res.status(HTTP_STATUS.CREATED).json({ status: 'success', payload: product });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const product = await productService.updateProduct(req.params.pid, req.body);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: product });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await productService.deleteProduct(req.params.pid);
      res.status(HTTP_STATUS.OK).json({ status: 'success', message: 'Producto eliminado' });
    } catch (error) {
      next(error);
    }
  }
}

export const productController = new ProductController();
