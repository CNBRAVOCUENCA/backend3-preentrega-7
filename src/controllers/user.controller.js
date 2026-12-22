import * as userService from '../services/user.service.js';
import { HTTP_STATUS } from '../constants/index.js';

class UserController {
  async getAll(req, res, next) {
    try {
      const users = await userService.listUsers(req.query);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: users });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const user = await userService.getUser(req.params.uid);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: user });
    } catch (error) {
      next(error);
    }
  }

  async create(req, res, next) {
    try {
      const user = await userService.createUser(req.body);
      res.status(HTTP_STATUS.CREATED).json({ status: 'success', payload: user });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const user = await userService.updateUser(req.params.uid, req.body);
      res.status(HTTP_STATUS.OK).json({ status: 'success', payload: user });
    } catch (error) {
      next(error);
    }
  }

  async remove(req, res, next) {
    try {
      await userService.deactivateUser(req.params.uid);
      res.status(HTTP_STATUS.OK).json({ status: 'success', message: 'Usuario desactivado' });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
