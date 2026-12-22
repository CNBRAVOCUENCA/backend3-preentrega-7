import dotenv from 'dotenv';

dotenv.config();

// Único archivo del proyecto que lee process.env.
const REQUIRED_VARS = ['PORT', 'MONGODB_URI', 'NODE_ENV'];
const VALID_ENVS = ['development', 'production', 'test'];

const missing = REQUIRED_VARS.filter((key) => !process.env[key] || process.env[key].trim() === '');
if (missing.length > 0) {
  throw new Error(
    `Faltan variables de entorno obligatorias: ${missing.join(', ')}. ` +
      'Copiá .env.example como .env y completá los valores.'
  );
}

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error(`PORT debe ser un número entero positivo (valor recibido: "${process.env.PORT}")`);
}

if (!VALID_ENVS.includes(process.env.NODE_ENV)) {
  throw new Error(`NODE_ENV debe ser uno de: ${VALID_ENVS.join(', ')} (valor recibido: "${process.env.NODE_ENV}")`);
}

const config = Object.freeze({
  port,
  mongodbUri: process.env.MONGODB_URI,
  nodeEnv: process.env.NODE_ENV,
  isProduction: process.env.NODE_ENV === 'production',
});

export default config;
