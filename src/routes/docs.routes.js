import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec, swaggerUiOptions } from '../docs/swagger.config.js';

// Solo monta la UI: la especificación se arma en docs/swagger.config.js.
const router = Router();

router.get('/docs.json', (req, res) => res.json(swaggerSpec));
router.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, swaggerUiOptions));

export default router;
