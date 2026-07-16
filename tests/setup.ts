import prisma, { pool } from '../src/config/prisma';
import { redis } from '../src/app';
import { imageQueue } from '../src/queue/image.queue';

afterAll(async () => {
  if (prisma) {
    await prisma.$disconnect();
  }

  // コネクションプール終了
  if (pool) {
    await pool.end();
  }

  // Redis関連の終了
  await redis.quit();
  await imageQueue.close();
});
