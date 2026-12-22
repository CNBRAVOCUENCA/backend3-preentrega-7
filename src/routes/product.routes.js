import { Router } from 'express';
import { productController as c } from '../controllers/product.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:pid', c.getById);
router.post('/', c.create);
router.put('/:pid', c.update);
router.delete('/:pid', c.remove);

export default router;
