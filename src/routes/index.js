import { Router } from 'express';
import productRoutes from './product.routes.js';
import userRoutes from './user.routes.js';
import mocksRoutes from './mocks.routes.js';
import orderRoutes from './order.routes.js';
import deliveryRoutes from './delivery.routes.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'ShipNow API' }));
router.use('/products', productRoutes);
router.use('/users', userRoutes);
router.use('/orders', orderRoutes);
router.use('/deliveries', deliveryRoutes);
router.use('/mocks', mocksRoutes);

export default router;
