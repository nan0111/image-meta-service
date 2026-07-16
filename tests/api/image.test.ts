import request from 'supertest';
import app from '../../src/app';
import prisma from '../../src/config/prisma';

const JPEG_1X1 = Buffer.from(
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAABAAEDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD3+iiigD//2Q==',
  'base64',
);

describe('Image API 動作確認テスト', () => {
  beforeAll(async () => {
    await prisma.image.deleteMany();
  });

  const waitForImageStatus = async (imageId: string, status: string, timeout = 10000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const res = await request(app).get(`/images/${imageId}`);
      if (res.body.status === status) return res.body;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error(`Timeout waiting for image status ${status}`);
  };

  it('画像がアップロードでき、一定時間内にWorkerが処理するか 期待ステータス:202', async () => {
    const response = await request(app).post('/images').attach('image', JPEG_1X1, 'test.jpg');

    expect(response.status).toBe(202);
    expect(response.body).toHaveProperty('imageId');
    await waitForImageStatus(response.body.imageId, 'COMPLETED');
  });

  it('画像無しでアップロードするとエラーになるか 期待ステータス:400', async () => {
    const response = await request(app).post('/images');
    expect(response.status).toBe(400);
  });

  it('get(`/images/${imageId}`) 画像の情報を取得できるか 期待ステータス:200', async () => {
    const uploadResponse = await request(app).post('/images').attach('image', JPEG_1X1, 'test.jpg');

    const imageId = uploadResponse.body.imageId;
    await waitForImageStatus(imageId, 'COMPLETED');

    const response = await request(app).get(`/images/${imageId}`);
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(imageId);
  });

  it('delete(`/images/${imageId}`) 画像を削除できるか 期待ステータス:204', async () => {
    const uploadResponse = await request(app).post('/images').attach('image', JPEG_1X1, 'test.jpg');

    const imageId = uploadResponse.body.imageId;
    await waitForImageStatus(imageId, 'COMPLETED');

    const response = await request(app).delete(`/images/${imageId}`);
    expect(response.status).toBe(204);
  });

  it('get(`/images/${imageId}/thumbnail`) サムネイルをダウンロードできるか 期待ステータス:200', async () => {
    const uploadResponse = await request(app).post('/images').attach('image', JPEG_1X1, 'test.jpg');

    const imageId = uploadResponse.body.imageId;
    await waitForImageStatus(imageId, 'COMPLETED');

    const response = await request(app).get(`/images/${imageId}/thumbnail`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/image\//);
  });

  it('get(`/images/${imageId}/original`) オリジナル画像をダウンロードできるか 期待ステータス:200', async () => {
    const uploadResponse = await request(app).post('/images').attach('image', JPEG_1X1, 'test.jpg');

    const imageId = uploadResponse.body.imageId;
    await waitForImageStatus(imageId, 'COMPLETED');

    const response = await request(app).get(`/images/${imageId}/original`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/image\//);
  });

  it('get(`/images/${imageId}/thumbnail`) 存在しないサムネイルをダウンロードはエラー 期待ステータス:404', async () => {
    const response = await request(app).get(
      '/images/00000000-0000-0000-0000-000000000000/thumbnail',
    );
    expect(response.status).toBe(404);
  });

  it('get(`/images/${imageId}/thumbnail`) imageIdのフォーマットエラー 期待ステータス:400', async () => {
    const response = await request(app).get('/images/invalid-id/thumbnail');
    expect(response.status).toBe(400);
  });

  it('get(`/images/${imageId}/original`) 存在しないオリジナル画像をダウンロードはエラー 期待ステータス:404', async () => {
    const response = await request(app).get(
      '/images/00000000-0000-0000-0000-000000000000/original',
    );
    expect(response.status).toBe(404);
  });

  it('get(`/images/${imageId}/original`) imageIdのフォーマットエラー 期待ステータス:400', async () => {
    const response = await request(app).get('/images/invalid-id/original');
    expect(response.status).toBe(400);
  });

  it('delete(`/images/${imageId}`) 存在しない画像を削除はエラー 期待ステータス:404', async () => {
    const response = await request(app).delete('/images/00000000-0000-0000-0000-000000000000');
    expect(response.status).toBe(404);
  });

  it('get(`/images/${imageId}`) 存在しない画像の情報を取得はエラー 期待ステータス:404', async () => {
    const response = await request(app).get('/images/00000000-0000-0000-0000-000000000000');
    expect(response.status).toBe(404);
  });
});
