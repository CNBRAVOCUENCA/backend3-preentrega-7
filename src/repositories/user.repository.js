import { UserModel } from '../models/user.model.js';

// Único lugar que conoce Mongoose para usuarios. Por defecto solo trae usuarios activos.
const DEFAULT_FILTER = { active: true };
const PUBLIC_PROJECTION = { __v: 0, isMock: 0 };

class UserRepository {
  getAll(filter = {}) {
    return UserModel.find({ ...DEFAULT_FILTER, ...filter }, PUBLIC_PROJECTION).sort({ createdAt: -1 }).lean();
  }

  getById(id) {
    return UserModel.findOne({ _id: id, ...DEFAULT_FILTER }, PUBLIC_PROJECTION).lean();
  }

  getByEmail(email) {
    return UserModel.findOne({ email }, PUBLIC_PROJECTION).lean();
  }

  async create(data) {
    const doc = await UserModel.create(data);
    return this.getById(doc._id);
  }

  update(id, data) {
    return UserModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, data, {
      new: true,
      runValidators: true,
      projection: PUBLIC_PROJECTION,
    }).lean();
  }

  // Inserción masiva (carga de datos de prueba). Devuelve solo los ids insertados.
  async insertMany(users) {
    const docs = await UserModel.insertMany(users, { ordered: true });
    return docs.map((d) => d._id);
  }

  // Agrega los metadatos de un archivo a la entidad y devuelve la entidad actualizada.
  addFile(id, metadata) {
    return UserModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, { $push: { documents: metadata } }, { new: true, projection: PUBLIC_PROJECTION }).lean();
  }

  deleteByIds(ids) {
    return UserModel.deleteMany({ _id: { $in: ids } }).then((res) => res.deletedCount);
  }

  deleteMocks() {
    return UserModel.deleteMany({ isMock: true }).then((r) => r.deletedCount);
  }

  deactivate(id) {
    return UserModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, { active: false }, { new: true }).lean();
  }
}

export const userRepository = new UserRepository();
