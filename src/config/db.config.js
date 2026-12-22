import mongoose from 'mongoose';
import config from './env.config.js';
import { logger } from './logger.config.js';

export const connectDB = async () => {
  await mongoose.connect(config.mongodbUri, { serverSelectionTimeoutMS: 10000 });
  logger.info(`Conexión a MongoDB establecida (${config.nodeEnv})`);
  // Recién con la conexión hecha se escuchan las caídas y reconexiones.
  mongoose.connection.on('disconnected', () => logger.warning('Se perdió la conexión con MongoDB'));
  mongoose.connection.on('reconnected', () => logger.info('Conexión con MongoDB restablecida'));
};
