import { Worker } from 'bullmq';
import sharp from 'sharp';
import { validateEnv } from '../config/env';
import prisma from '../config/prisma';
import { S3Storage } from '../storage/s3.storage';
import { ImageRepository } from '../repositories/image.repository';
import { ImageStatus, Prisma } from '@prisma/client';
import { logger } from '../utils/logger';

const env = validateEnv();
const storageService = new S3Storage();
const imageRepository = new ImageRepository(prisma);

export const imageWorker = new Worker(
  'process-image',
  async (job) => {
    const { imageId } = job.data;
    const image = await imageRepository.findById(imageId);
    if (!image) throw new Error('Image not found');

    logger.info({ imageId }, 'Worker(process-image) started');

    await imageRepository.update(imageId, { status: ImageStatus.PROCESSING });

    try {
      // Download
      const buffer = await storageService.download(image.originalKey);

      // Metadata & Thumbnail
      const metadata = await sharp(buffer).metadata();
      const thumbnail = await sharp(buffer)
        .resize({ width: 300, withoutEnlargement: true })
        .jpeg({ quality: 80 })
        .toBuffer();

      // Upload Thumbnail
      const thumbnailKey = `thumbnails/${imageId}.jpg`;
      await storageService.upload(thumbnail, thumbnailKey);

      // Update DB
      try {
        await imageRepository.update(imageId, {
          status: ImageStatus.COMPLETED,
          thumbnailKey,
          width: metadata.width,
          height: metadata.height,
          format: metadata.format,
          size: buffer.length,
          metadata: metadata as unknown as Prisma.JsonObject,
        });
      } catch (updateError) {
        logger.error({ imageId, error: updateError }, 'Failed to update image status to COMPLETED');
      }

      logger.info({ imageId }, 'Worker(process-image) completed successfully.');
    } catch (error) {
      logger.error({ imageId, error }, 'Image processing failed');
      try {
        await imageRepository.update(imageId, { status: ImageStatus.FAILED });
      } catch (updateError) {
        logger.error({ imageId, error: updateError }, 'Failed to update image status to FAILED');
      }
      throw error;
    }
  },
  {
    connection: {
      url: env.REDIS_URL,
    },
  },
);
