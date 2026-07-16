import { Queue } from 'bullmq';
import { validateEnv } from '../config/env';

const env = validateEnv();

export const imageQueue = new Queue('process-image', {
  connection: {
    url: env.REDIS_URL,
  },
});
