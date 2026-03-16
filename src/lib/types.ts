export interface User {
  id: string;
  name: string;
  email: string;
  pin: string;
  createdAt: string;
}

export interface Document {
  id: string;
  userId: string;
  documentName: string;
  documentType: DocumentType;
  filePath: string;
  fileSize: number;
  extractedText: string;
  uploadStatus: UploadStatus;
  syncStatus: SyncStatus;
  createdAt: string;
  thumbnail?: string;
  mimeType: string;
}

export interface OcrMetadata {
  id: string;
  documentId: string;
  name?: string;
  dob?: string;
  gender?: string;
  aadhaarNumber?: string;
  panNumber?: string;
  imageUrl?: string;
}

export type DocumentType = 'aadhaar' | 'pan' | 'driving_license' | 'income_tax' | 'others';
export type UploadStatus = 'pending' | 'processing' | 'completed' | 'error';
export type SyncStatus = 'synced' | 'pending' | 'offline';

export const DOCUMENT_CATEGORIES: Record<DocumentType, string> = {
  aadhaar: 'Aadhaar Cards',
  pan: 'PAN Cards',
  driving_license: 'Driving License',
  income_tax: 'Income Tax Returns',
  others: 'Others',
};
