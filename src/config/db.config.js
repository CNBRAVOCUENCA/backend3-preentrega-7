import mongoose from 'mongoose';
import config from './env.config.js';

export const connectDB = async () => {
  await mongoose.connect(config.mongodbUri);
  console.log(`MongoDB conectado (${config.nodeEnv})`);
};
