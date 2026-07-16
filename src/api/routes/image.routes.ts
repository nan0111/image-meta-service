import { Router } from 'express';
import multer from 'multer';
import { ImageController } from '../controllers/image.controller';
import { ImageService } from '../../services/image.service';
import { ImageRepository } from '../../repositories/image.repository';
import prisma from '../../config/prisma';
import { S3Storage } from '../../storage/s3.storage';
import { imageQueue } from '../../queue/image.queue';

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

const imageRepository = new ImageRepository(prisma);
const storageService = new S3Storage();
const imageService = new ImageService(imageRepository, storageService, imageQueue);
const imageController = new ImageController(imageService);

router.post('/', upload.single('image'), imageController.upload);
router.get('/:id', imageController.get);
router.get('/:id/thumbnail', imageController.getThumbnail);
router.get('/:id/original', imageController.getOriginal);
router.delete('/:id', imageController.delete);

export default router;
