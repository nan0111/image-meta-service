import { Request, Response } from 'express';
import prisma from '../../config/prisma';
import { imageQueue } from '../../queue/image.queue';
import { S3Client, ListBucketsCommand } from '@aws-sdk/client-s3';
import { validateEnv } from '../../config/env';

const env = validateEnv();

export const healthCheck = async (req: Request, res: Response) => {
  try {
    // 1. DB Check
    await prisma.$queryRaw`SELECT 1`;

    // 2. Redis Check
    await imageQueue.waitUntilReady();

    // 3. MinIO Check
    const s3 = new S3Client({
      endpoint: env.S3_ENDPOINT,
      region: env.S3_REGION,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY,
        secretAccessKey: env.S3_SECRET_KEY,
      },
      forcePathStyle: true,
    });
    await s3.send(new ListBucketsCommand({}));

    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      message: 'Service unavailable',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
