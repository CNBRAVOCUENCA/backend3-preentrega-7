import { Router } from 'express';
import { userController as c } from '../controllers/user.controller.js';
import { uploadUserDocument } from '../config/index.js';
import { fileController as files } from '../controllers/file.controller.js';

const router = Router();

router.get('/', c.getAll);
router.get('/:uid', c.getById);
router.post('/', c.create);
router.put('/:uid', c.update);
router.delete('/:uid', c.remove);

// Documentos del usuario (multipart/form-data, campo "document" + documentType)
router.post('/:uid/documents', uploadUserDocument, files.uploadUserDocument);
router.get('/:uid/documents', files.listUserDocuments);

export default router;
