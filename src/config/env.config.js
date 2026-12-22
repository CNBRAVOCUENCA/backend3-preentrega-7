import dotenv from 'dotenv';

// Cada entorno tiene su archivo: con NODE_ENV=test se lee .env.test (base de datos y variables propias del testing).
dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env', quiet: true });

// Único archivo del proyecto que lee process.env.
const REQUIRED_VARS = ['PORT', 'MONGODB_URI', 'NODE_ENV'];
const VALID_ENVS = ['development', 'production', 'test'];
const VALID_LOG_LEVELS = ['fatal', 'error', 'warning', 'info', 'http', 'debug'];

// Se juntan todos los problemas en vez de cortar en el primero.
// server.js llama a assertValidConfig() apenas arranca: si hay errores, se registran como "fatal" y la app no levanta.
const problems = [];

const missing = REQUIRED_VARS.filter((key) => !process.env[key] || process.env[key].trim() === '');
if (missing.length > 0) {
  problems.push(`Faltan variables de entorno obligatorias: ${missing.join(', ')}. Copiá .env.example como .env y completá los valores.`);
}

const port = Number(process.env.PORT);
if (process.env.PORT && (!Number.isInteger(port) || port <= 0)) {
  problems.push(`PORT debe ser un número entero positivo (valor recibido: "${process.env.PORT}")`);
}

const nodeEnv = VALID_ENVS.includes(process.env.NODE_ENV) ? process.env.NODE_ENV : 'development';
if (process.env.NODE_ENV && !VALID_ENVS.includes(process.env.NODE_ENV)) {
  problems.push(`NODE_ENV debe ser uno de: ${VALID_ENVS.join(', ')} (valor recibido: "${process.env.NODE_ENV}")`);
}

const logLevel = process.env.LOG_LEVEL;
if (logLevel && !VALID_LOG_LEVELS.includes(logLevel)) {
  problems.push(`LOG_LEVEL debe ser uno de: ${VALID_LOG_LEVELS.join(', ')} (valor recibido: "${logLevel}")`);
}

const config = Object.freeze({
  port,
  mongodbUri: process.env.MONGODB_URI,
  nodeEnv,
  isProduction: nodeEnv === 'production',
  logLevel: VALID_LOG_LEVELS.includes(logLevel) ? logLevel : undefined,
  logDir: process.env.LOG_DIR || 'logs',
  uploadDir: process.env.UPLOAD_DIR || 'uploads',
});

export class ConfigError extends Error {}

export const assertValidConfig = () => {
  if (problems.length > 0) throw new ConfigError(problems.join(' | '));
};

export default config;
