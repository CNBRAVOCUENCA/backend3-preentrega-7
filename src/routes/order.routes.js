import { Router } from 'express';
import { orderController as c } from '../controllers/order.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:oid', c.getById);
router.post('/', c.create);
router.patch('/:oid/status', c.changeStatus);

export default router;
