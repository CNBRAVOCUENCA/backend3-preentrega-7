import express from 'express';
import router from './routes/index.js';
import { notFound, errorHandler } from './middlewares/error.middleware.js';

const app = express();

app.use(express.json());
app.use('/api', router);
app.use(notFound);
app.use(errorHandler);

export default app;
