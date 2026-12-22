import config, { logger, LOG_LEVELS } from '../config/index.js';

// Herramienta interna (no es funcionalidad del negocio): dispara un log de cada nivel
// para comprobar que aparecen en consola y en los archivos que correspondan.
export const testLogger = (req, res) => {
  const stamp = new Date().toISOString();
  logger.debug(`[loggerTest ${stamp}] Mensaje de depuración`);
  logger.http(`[loggerTest ${stamp}] Mensaje http`);
  logger.info(`[loggerTest ${stamp}] Mensaje informativo`);
  logger.warning(`[loggerTest ${stamp}] Advertencia de prueba`);
  logger.error(`[loggerTest ${stamp}] Error de prueba`);
  logger.fatal(`[loggerTest ${stamp}] Falla crítica de prueba`);

  const active = Object.keys(LOG_LEVELS).filter((lvl) => LOG_LEVELS[lvl] <= LOG_LEVELS[logger.level]);
  res.status(200).json({
    status: 'success',
    message: 'Se generó un log de cada nivel',
    payload: {
      entorno: config.nodeEnv,
      nivelMinimo: logger.level,
      nivelesQueSeMuestran: active,
      nivelesQueNoSeMuestran: Object.keys(LOG_LEVELS).filter((l) => !active.includes(l)),
      archivos: config.nodeEnv === 'test' ? 'deshabilitados en test' : {
        errores: `${config.logDir}/error-AAAA-MM-DD.log (solo error y fatal)`,
        general: `${config.logDir}/app-AAAA-MM-DD.log (desde info)`,
      },
    },
  });
};
