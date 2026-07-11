import React from 'react';

export interface UploadedImage {
  id: number;
  original_name: string;
  stored_name: string;
  path: string;
  url: string;
  sort_order: number;
  created_at: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error';
  message: React.ReactNode;
}

export interface Folder {
  id: number;
  name: string;
  is_archived: boolean;
  archived_at: string | null;
  created_at: string;
  files_count?: number; // count of non-archived files inside
  parent_id?: number | null;
}

export interface MergedFile {
  id: number;
  display_name: string;
  filename: string;
  path: string;
  file_size: number;
  url: string;
  folder_id: number | null;
  is_archived: boolean;
  archived_at: string | null;
  created_at: string;
}

export interface PdfSettings {
  pageSize: 'a4' | 'letter' | 'original';
  orientation: 'portrait' | 'landscape' | 'auto';
  margin: 'none' | 'thin' | 'thick';
  imageFit: 'contain' | 'fill' | 'original';
  quality: 'low' | 'medium' | 'high' | 'original';
}

