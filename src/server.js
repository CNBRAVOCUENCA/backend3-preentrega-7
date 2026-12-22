import config, { assertValidConfig, connectDB, logger, flushLogger } from './config/index.js';
import app from './app.js';

// Errores que se escapan de todo: se registran como fatales antes de que el proceso termine.
process.on('unhandledRejection', (reason) => logger.fatal('Promesa rechazada sin manejar', reason instanceof Error ? reason : { reason }));
process.on('uncaughtException', async (error) => {
  logger.fatal('Excepción no capturada: el servidor se detiene', error);
  await flushLogger();
  process.exit(1);
});

const start = async () => {
  try {
    assertValidConfig();
  } catch (error) {
    logger.fatal(`Configuración inválida: ${error.message}`);
    await flushLogger();
    process.exit(1);
  }

  try {
    await connectDB();
  } catch (error) {
    logger.fatal(`No se pudo conectar a MongoDB: ${error.message}`);
    await flushLogger();
    process.exit(1);
  }

  app.listen(config.port, () => {
    logger.info(`Servidor ShipNow escuchando en el puerto ${config.port}`);
    logger.debug(`Entorno: ${config.nodeEnv} · documentación de logs en el README`);
  });
};

start();
