import express from 'express';
import Redis from 'ioredis';
import imageRoutes from './api/routes/image.routes';
import healthRoutes from './api/routes/health.routes';
import prisma from './config/prisma';
import { validateEnv } from './config/env';
import { logger } from './utils/logger';
import { errorHandler } from './middlewares/errorHandler';

const env = validateEnv();
export const redis = new Redis(env.REDIS_URL);

export const checkConnections = async () => {
  try {
    await prisma.$connect();
    await redis.ping();
    logger.info('Database and Redis connections established');
  } catch (error) {
    logger.error({ error }, 'Failed to establish connections');
    throw error;
  }
};

const app = express();

app.use(express.json());

app.use('/images', imageRoutes);
app.use('/health', healthRoutes);

app.use(errorHandler);

export default app;
