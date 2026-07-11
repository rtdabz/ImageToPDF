import React, { useRef, useState } from 'react';
import { router } from '@inertiajs/react';

interface UploadZoneProps {
  onAddToast: (type: 'success' | 'error', message: React.ReactNode) => void;
}

export default function UploadZone({ onAddToast }: UploadZoneProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(e.target.files);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const uploadFiles = (files: FileList) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const maxBytes = 10 * 1024 * 1024; // 10MB
    const formData = new FormData();
    let hasInvalidFile = false;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!validTypes.includes(file.type)) {
        onAddToast('error', `Invalid file type: ${file.name}. Only JPG, PNG, WEBP are allowed.`);
        hasInvalidFile = true;
        continue;
      }
      if (file.size > maxBytes) {
        onAddToast('error', `File too large: ${file.name}. Max size is 10MB.`);
        hasInvalidFile = true;
        continue;
      }
      formData.append('images[]', file);
    }

    if (formData.getAll('images[]').length === 0) {
      if (!hasInvalidFile) {
        onAddToast('error', 'No files to upload.');
      }
      return;
    }

    setIsUploading(true);

    router.post('/images/upload', formData, {
      forceFormData: true,
      onSuccess: () => {
        setIsUploading(false);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      },
      onError: (errors) => {
        setIsUploading(false);
        const errorMsg = Object.values(errors).join(', ');
        onAddToast('error', errorMsg || 'An error occurred while uploading.');
      },
    });
  };

  return (
    <div
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 ${
        isDragActive
          ? 'border-indigo-500 bg-indigo-950/20'
          : 'border-slate-700 bg-slate-800/50 hover:border-indigo-500/50 hover:bg-slate-800'
      } ${isUploading ? 'pointer-events-none opacity-70' : 'cursor-pointer'}`}
      onClick={onButtonClick}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={handleFileChange}
        disabled={isUploading}
      />

      <div className="flex flex-col items-center justify-center space-y-4">
        {isUploading ? (
          <>
            <svg className="animate-spin h-10 w-10 text-indigo-500" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <p className="text-indigo-400 font-medium">Uploading images, please wait...</p>
          </>
        ) : (
          <>
            <div className="p-4 bg-slate-800 rounded-full border border-slate-700 text-indigo-400 transition-transform">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <p className="text-slate-100 font-semibold text-lg">
                Drag and drop your images here, or <span className="text-indigo-400">browse</span>
              </p>
              <p className="text-slate-400 text-sm mt-1">Supports JPG, JPEG, PNG, WEBP up to 10MB each</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
