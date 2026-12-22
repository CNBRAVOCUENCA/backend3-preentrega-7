import mongoose from 'mongoose';

// Metadatos de un archivo subido. El archivo vive en la carpeta uploads/; en MongoDB solo se guarda esto.
export const fileMetadataSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    path: { type: String, required: true }, // relativo a la carpeta de uploads
    mimeType: { type: String, required: true },
    size: { type: Number, required: true }, // bytes
    documentType: { type: String, default: null },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);
