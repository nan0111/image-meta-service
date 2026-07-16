import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { Readable } from 'stream';
// import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { StorageService } from './storage.interface';

export class S3Storage implements StorageService {
  private client: S3Client;
  private bucket: string;

  constructor() {
    this.client = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY!,
        secretAccessKey: process.env.S3_SECRET_KEY!,
      },
      forcePathStyle: true, // MinIOで必要
    });
    this.bucket = process.env.S3_BUCKET!;
  }

  async upload(buffer: Buffer, key: string): Promise<void> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: buffer,
      }),
    );
  }

  async download(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    return Buffer.from(await response.Body!.transformToByteArray());
  }

  async downloadStream(key: string): Promise<Readable> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
    return response.Body as Readable;
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );
  }

  //   async createSignedUrl(key: string, expiresIn: number): Promise<string> {
  //     const command = new GetObjectCommand({ Bucket: this.bucket, Key: key });
  //     const url = new URL(await getSignedUrl(this.client, command, { expiresIn }));
  //     const baseUrl = new URL(process.env.PUBLIC_S3_BASE_URL!);

  //     url.protocol = baseUrl.protocol;
  //     url.host = baseUrl.host;

  //     return url.toString();
  //   }
}
