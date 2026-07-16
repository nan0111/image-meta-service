import { Request, Response, NextFunction } from 'express';
import { ImageService } from '../../services/image.service';
// import { validateEnv } from '../../config/env';

// const env = validateEnv();

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

export class ImageController {
  constructor(private imageService: ImageService) {}

  upload = async (req: MulterRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }
      const image = await this.imageService.uploadImage({
        buffer: req.file.buffer,
        originalname: req.file.originalname,
      });
      res.status(202).json({ imageId: image.id, status: image.status });
    } catch (error) {
      next(error);
    }
  };

  get = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];
      const image = await this.imageService.getImage(id);
      if (!image) {
        return res.status(404).json({ error: 'Image not found' });
      }
      res.json(image);
    } catch (error) {
      next(error);
    }
  };

  delete = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];

      // IDの形式チェック (UUID)
      if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid ID format' });
      }

      await this.imageService.deleteImage(id);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error && error.message === 'Image not found') {
        return res.status(404).json({ error: 'Image not found' });
      }
      next(error);
    }
  };

  getThumbnail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];

      // IDの形式チェック (UUID)
      if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid ID format' });
      }

      const stream = await this.imageService.getThumbnailStream(id);

      res.setHeader('Content-Type', 'image/jpeg');
      stream.pipe(res);
    } catch (error) {
      if (error instanceof Error && error.message === 'Thumbnail not found') {
        return res.status(404).json({ error: 'Thumbnail not found' });
      }
      if (error instanceof Error && error.message === 'Image not found') {
        return res.status(404).json({ error: 'Image not found' });
      }
      next(error);
    }
  };

  getOriginal = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = typeof req.params.id === 'string' ? req.params.id : req.params.id[0];

      // IDの形式チェック (UUID)
      if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
        return res.status(400).json({ error: 'Invalid ID format' });
      }

      const stream = await this.imageService.getOriginalStream(id);

      res.setHeader('Content-Type', 'image/jpeg');
      stream.pipe(res);
    } catch (error) {
      if (error instanceof Error && error.message === 'Image not found') {
        return res.status(404).json({ error: 'Image not found' });
      }
      next(error);
    }
  };
}
