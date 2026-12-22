import { Router } from 'express';
import { deliveryController as c } from '../controllers/delivery.controller.js';
import { uploadDeliveryReceipt } from '../config/index.js';
import { fileController as files } from '../controllers/file.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:did', c.getById);
router.patch('/:did/status', c.changeStatus);

// Comprobante de entrega (multipart/form-data, campo "receipt")
router.post('/:did/receipts', uploadDeliveryReceipt, files.uploadDeliveryReceipt);

export default router;
