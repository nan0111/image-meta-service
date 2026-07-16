/**
 * 環境変数のバリデーション定義。
 * アプリケーション起動時に必要な環境変数が存在し、正しい形式であることを保証する。
 */
import { z } from 'zod';
import { logger } from '../utils/logger';

const envSchema = z.object({
  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  SIGNED_URL_EXPIRES: z.string().default('60').transform(Number),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
});

export const validateEnv = () => {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    logger.error({ err: result.error }, 'Invalid environment variables');
    process.exit(1);
  }
  return result.data;
};
