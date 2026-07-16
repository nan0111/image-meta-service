import { Readable } from 'stream';

export interface StorageService {
  upload(buffer: Buffer, key: string): Promise<void>;
  download(key: string): Promise<Buffer>;
  downloadStream(key: string): Promise<Readable>;
  delete(key: string): Promise<void>;
  // createSignedUrl(key: string, expiresIn: number): Promise<string>;
}
