import { UserModel } from '../models/user.model.js';

// Único lugar que conoce Mongoose para usuarios. Por defecto solo trae usuarios activos.
const DEFAULT_FILTER = { active: true };
const PUBLIC_PROJECTION = { __v: 0 };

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

  deactivate(id) {
    return UserModel.findOneAndUpdate({ _id: id, ...DEFAULT_FILTER }, { active: false }, { new: true }).lean();
  }
}

export const userRepository = new UserRepository();
