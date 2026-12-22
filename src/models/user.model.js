import mongoose from 'mongoose';
import { fileMetadataSchema } from './file-metadata.schema.js';
import { USER_ROLES } from '../constants/index.js';

const userSchema = new mongoose.Schema(
  {
    first_name: { type: String, required: true, trim: true },
    last_name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, default: '', trim: true },
    role: { type: String, enum: Object.values(USER_ROLES), default: USER_ROLES.USER },
    active: { type: Boolean, default: true },
    // Datos del repartidor (solo para role COURIER)
    vehicle: { type: String, default: null },
    // true = registro generado por el módulo de mocking
    // Documentos del usuario (DNI, licencia, etc.): solo metadatos
    documents: { type: [fileMetadataSchema], default: [] },
    isMock: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const UserModel = mongoose.model('User', userSchema);
