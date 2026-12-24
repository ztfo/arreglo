import express from 'express';
import cors from 'cors';
import { betaPublicRouter } from './routes/beta.js';
import { healthRouter } from './routes/health.js';

export function createApp() {
  const app = express();

  app.use(cors({
    origin: ['https://arreglo.ai', 'https://www.arreglo.ai', /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
  }));
  app.use(express.json({ limit: '10kb' }));

  app.use('/health', healthRouter);
  app.use('/v1/beta', betaPublicRouter);

  return app;
}
