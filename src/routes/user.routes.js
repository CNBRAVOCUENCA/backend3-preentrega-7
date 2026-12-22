import { Router } from 'express';
import { userController as c } from '../controllers/user.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:uid', c.getById);
router.post('/', c.create);
router.put('/:uid', c.update);
router.delete('/:uid', c.remove);

export default router;
