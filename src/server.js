// La configuración se valida al importarla: si falta una variable, la app no arranca.
import config, { connectDB } from './config/index.js';
import app from './app.js';

const start = async () => {
  try {
    await connectDB();
    app.listen(config.port, () => console.log(`ShipNow escuchando en http://localhost:${config.port}`));
  } catch (error) {
    console.error('No se pudo iniciar ShipNow:', error.message);
    process.exit(1);
  }
};

start();
