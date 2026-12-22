import { Router } from 'express';
import productRoutes from './product.routes.js';
import userRoutes from './user.routes.js';

const router = Router();

router.get('/health', (req, res) => res.json({ status: 'ok', service: 'ShipNow API' }));
router.use('/products', productRoutes);
router.use('/users', userRoutes);

export default router;
