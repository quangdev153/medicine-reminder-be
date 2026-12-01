import type { UploadApiResponse } from 'cloudinary';
import { v2 as cloudinary } from 'cloudinary';

export interface UploadedDoseLogImage {
  secureUrl: string;
  publicId: string;
}

export interface DoseLogMedia {
  upload(buffer: Buffer, mimeType: string): Promise<UploadedDoseLogImage>;
  delete(publicId: string): Promise<void>;
}

export class CloudinaryDoseLogMedia implements DoseLogMedia {
  constructor() {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (CLOUDINARY_CLOUD_NAME && CLOUDINARY_API_KEY && CLOUDINARY_API_SECRET) {
      cloudinary.config({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
        secure: true,
      });
    }
  }

  async upload(buffer: Buffer, mimeType: string, folder = 'medicine-reminder/dose-logs'): Promise<UploadedDoseLogImage> {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error('Image upload failed');
    }
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          type: 'upload',
          format: mimeType.split('/')[1],
        },
        (error, response) => {
          if (error || !response) {
            reject(new Error('Image upload failed'));
            return;
          }
          resolve(response);
        },
      );
      stream.end(buffer);
    });

    if (!result.secure_url.startsWith('https://')) {
      await this.delete(result.public_id).catch(() => undefined);
      throw new Error('Image provider returned an insecure URL');
    }
    return { secureUrl: result.secure_url, publicId: result.public_id };
  }

  async delete(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image', type: 'upload' });
    } catch {
      throw new Error('Image cleanup failed');
    }
  }
}
