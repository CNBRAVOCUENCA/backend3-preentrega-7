import { Router } from 'express';
import { mocksController as c } from '../controllers/mocks.controller.js';

const router = Router();

// Datos simulados (no se guardan)
router.get('/users', c.users);
router.get('/couriers', c.couriers);
router.get('/orders', c.orders);
router.get('/deliveries', c.deliveries);

// Carga en MongoDB
router.post('/seed', c.seed);
router.post('/seed/all', c.seedAll);
router.delete('/', c.clear);

export default router;
