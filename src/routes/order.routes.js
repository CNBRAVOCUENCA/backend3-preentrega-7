import { Router } from 'express';
import { orderController as c } from '../controllers/order.controller.js';
import { uploadOrderReceipt } from '../config/index.js';
import { fileController as files } from '../controllers/file.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:oid', c.getById);
router.post('/', c.create);
router.patch('/:oid/status', c.changeStatus);

// Comprobante del pedido (multipart/form-data, campo "receipt")
router.post('/:oid/receipts', uploadOrderReceipt, files.uploadOrderReceipt);

export default router;
