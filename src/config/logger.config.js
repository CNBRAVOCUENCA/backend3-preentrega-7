import path from 'node:path';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import config from './env.config.js';

// Niveles propios de ShipNow (cuanto más chico el número, más grave).
export const LOG_LEVELS = Object.freeze({
  fatal: 0,
  error: 1,
  warning: 2,
  info: 3,
  http: 4,
  debug: 5,
});

winston.addColors({ fatal: 'bold white redBG', error: 'red', warning: 'yellow', info: 'green', http: 'magenta', debug: 'blue' });

// Desarrollo: todo desde debug. Producción: desde info. Test: solo errores (y sin consola ni archivos).
const DEFAULT_LEVEL_BY_ENV = { development: 'debug', production: 'info', test: 'error' };
const level = config.logLevel ?? DEFAULT_LEVEL_BY_ENV[config.nodeEnv];

// 2027-01-09 10:12:03 [info]    Servidor ShipNow escuchando en el puerto 8080
const lineFormat = winston.format.printf(({ timestamp, level: lvl, message, stack, ...meta }) => {
  const extra = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  return `${timestamp} [${lvl}] ${message}${extra}${stack ? `\n${stack}` : ''}`;
});

const baseFormat = winston.format.combine(
  winston.format.errors({ stack: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
);

// Solo deja pasar los niveles indicados (para que error.log no tenga info ni debug).
const onlyLevels = (...levels) => winston.format((info) => (levels.includes(info.level) ? info : false))();

const transports = [
  new winston.transports.Console({
    // En test la consola queda en silencio para que la salida de Mocha sea legible.
    silent: config.nodeEnv === 'test',
    format: winston.format.combine(baseFormat, config.isProduction ? winston.format.uncolorize() : winston.format.colorize(), lineFormat),
  }),
];

if (config.nodeEnv !== 'test') {
  const dir = path.resolve(config.logDir);
  transports.push(
    // logs/error-AAAA-MM-DD.log → solo error y fatal. Rota por día, se conservan 14 días, máximo 20 MB por archivo.
    new DailyRotateFile({
      dirname: dir,
      filename: 'error-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxSize: '20m',
      maxFiles: '14d',
      format: winston.format.combine(baseFormat, onlyLevels('error', 'fatal'), lineFormat),
    }),
    // logs/app-AAAA-MM-DD.log → historial general desde info. Se conservan 7 días y se comprimen los viejos.
    new DailyRotateFile({
      dirname: dir,
      filename: 'app-%DATE%.log',
      datePattern: 'YYYY-MM-DD',
      level: 'info',
      maxSize: '20m',
      maxFiles: '7d',
      zippedArchive: true,
      format: winston.format.combine(baseFormat, lineFormat),
    })
  );
}

export const logger = winston.createLogger({ levels: LOG_LEVELS, level, transports, exitOnError: false });

// Morgan/Express pueden escribir acá para registrar cada request como "http".
export const httpStream = { write: (message) => logger.http(message.trim()) };

// Espera a que los archivos terminen de escribirse (antes de process.exit).
export const flushLogger = () =>
  new Promise((resolve) => {
    logger.on('finish', resolve);
    logger.end();
    setTimeout(resolve, 1500);
  });
