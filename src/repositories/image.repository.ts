import { PrismaClient, Image, ImageStatus, Prisma } from '@prisma/client';

export class ImageRepository {
  constructor(private prisma: PrismaClient) {}

  async create(data: { originalKey: string; status?: ImageStatus }): Promise<Image> {
    return this.prisma.image.create({
      data: {
        originalKey: data.originalKey,
        status: data.status || ImageStatus.UPLOADED,
      },
    });
  }

  async findById(id: string): Promise<Image | null> {
    return this.prisma.image.findUnique({
      where: { id },
    });
  }

  async update(id: string, data: Prisma.ImageUpdateInput): Promise<Image> {
    return this.prisma.image.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<Image> {
    return this.prisma.image.delete({
      where: { id },
    });
  }
}
