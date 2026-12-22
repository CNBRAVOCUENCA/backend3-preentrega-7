import { Router } from 'express';
import { deliveryController as c } from '../controllers/delivery.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:did', c.getById);
router.patch('/:did/status', c.changeStatus);

export default router;
