import { ImageRepository } from '../repositories/image.repository';
import { StorageService } from '../storage/storage.interface';
import { Queue } from 'bullmq';
import { Image } from '@prisma/client';
import { logger } from '../utils/logger';

export class ImageService {
  constructor(
    private imageRepository: ImageRepository,
    private storageService: StorageService,
    private imageQueue: Queue,
  ) {}

  async uploadImage(file: { buffer: Buffer; originalname: string }): Promise<Image> {
    const key = `images/${Date.now()}-${file.originalname}`;

    logger.info({ key, originalname: file.originalname }, 'image.service uploadImage() started');

    try {
      // 1. Storageに保存
      await this.storageService.upload(file.buffer, key);

      // 2. DBに登録
      const image = await this.imageRepository.create({
        originalKey: key,
      });

      // 3. QueueにJob登録
      await this.imageQueue.add('process-image', { imageId: image.id });

      logger.info(
        { key, originalname: file.originalname, imageId: image.id },
        'image.service uploadImage() Image uploaded successfully',
      );
      return image;
    } catch (error) {
      logger.error({ error, key }, 'image.service uploadImage() Failed to upload image');
      throw error;
    }
  }

  async getImage(id: string): Promise<Image | null> {
    logger.info({ imageId: id }, 'image.service getImage() started');
    return this.imageRepository.findById(id);
  }

  async deleteImage(id: string): Promise<void> {
    logger.info({ imageId: id }, 'image.service deleteImage() started');
    const image = await this.imageRepository.findById(id);
    if (!image) {
      logger.warn({ imageId: id }, 'image.service deleteImage() Image not found for deletion');
      throw new Error('Image not found');
    }

    try {
      // Storageから削除
      await this.storageService.delete(image.originalKey);
      if (image.thumbnailKey) {
        await this.storageService.delete(image.thumbnailKey);
      }

      // DBから削除
      await this.imageRepository.delete(id);
      logger.info({ imageId: id }, 'image.service deleteImage() Image deleted successfully');
    } catch (error) {
      logger.error({ error, imageId: id }, 'image.service deleteImage() Failed to delete image');
      throw error;
    }
  }

  async getThumbnailStream(id: string): Promise<import('stream').Readable> {
    logger.info({ imageId: id }, 'image.service getThumbnailStream() started');
    const image = await this.imageRepository.findById(id);
    if (!image || !image.thumbnailKey) throw new Error('Thumbnail not found');

    return this.storageService.downloadStream(image.thumbnailKey);
  }

  async getOriginalStream(id: string): Promise<import('stream').Readable> {
    logger.info({ imageId: id }, 'image.service getOriginalStream() started');
    const image = await this.imageRepository.findById(id);
    if (!image) throw new Error('Image not found');

    return this.storageService.downloadStream(image.originalKey);
  }
}
