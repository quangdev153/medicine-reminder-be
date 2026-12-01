import { imageUpload, validateImage } from './image-upload.js';

export const doseLogUpload = imageUpload;

export function validateDoseLogUpload(file: Express.Multer.File | undefined): void {
  validateImage(file, true);
}
