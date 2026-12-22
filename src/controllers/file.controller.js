import * as fileService from '../services/file.service.js';
import { HTTP_STATUS } from '../constants/index.js';

const handle = (fn, status = HTTP_STATUS.OK) => async (req, res, next) => {
  try {
    res.status(status).json({ status: 'success', payload: await fn(req) });
  } catch (error) {
    next(error);
  }
};

class FileController {
  uploadUserDocument = handle((req) => fileService.uploadUserDocument(req.params.uid, req.body?.documentType, req.file), HTTP_STATUS.CREATED);
  listUserDocuments = handle((req) => fileService.listUserDocuments(req.params.uid));
  uploadOrderReceipt = handle((req) => fileService.uploadOrderReceipt(req.params.oid, req.file), HTTP_STATUS.CREATED);
  uploadDeliveryReceipt = handle((req) => fileService.uploadDeliveryReceipt(req.params.did, req.file), HTTP_STATUS.CREATED);
}

export const fileController = new FileController();
