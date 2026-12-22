import { Router } from 'express';
import productRoutes from './product.routes.js';
import userRoutes from './user.routes.js';
import mocksRoutes from './mocks.routes.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'ShipNow API' }));
router.use('/products', productRoutes);
router.use('/users', userRoutes);
router.use('/mocks', mocksRoutes);

export default router;
