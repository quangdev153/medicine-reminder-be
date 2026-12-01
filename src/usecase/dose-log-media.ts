export interface DoseLogMediaUpload {
  secureUrl: string;
  publicId: string;
}

export interface DoseLogMedia {
  upload(buffer: Buffer, mimeType: string): Promise<DoseLogMediaUpload>;
  delete(publicId: string): Promise<void>;
}
