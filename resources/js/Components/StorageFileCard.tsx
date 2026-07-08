import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { MergedFile, Folder } from '../types';
import { formatFileSize } from '../utils/formatFileSize';

interface StorageFileCardProps {
  file: MergedFile;
  isSelected: boolean;
  folders: Folder[];
  onSelectToggle: (id: number, checked: boolean) => void;
  onRenameSuccess: (id: number, newName: string) => void;
  onMoveSuccess: (id: number, folderId: number | null) => void;
  onArchive: (id: number) => void;
  onAddToast: (type: 'success' | 'error', message: React.ReactNode) => void;
}

export default function StorageFileCard({
  file,
  isSelected,
  folders,
  onSelectToggle,
  onRenameSuccess,
  onMoveSuccess,
  onArchive,
  onAddToast,
}: StorageFileCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(file.display_name);
  const [isSaving, setIsSaving] = useState(false);
  const [showMoveDropdown, setShowMoveDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowMoveDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleRenameConfirm = async () => {
    if (!editName.trim()) {
      onAddToast('error', 'Display name cannot be empty.');
      return;
    }
    if (editName.length > 100) {
      onAddToast('error', 'Display name cannot exceed 100 characters.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await axios.put(`/storage-library/${file.id}/rename`, {
        display_name: editName,
      });
      if (response.data.success) {
        onRenameSuccess(file.id, response.data.display_name);
        setIsEditing(false);
        onAddToast('success', 'File renamed successfully.');
      }
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.errors?.display_name?.[0] || 'Failed to rename file.';
      onAddToast('error', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setEditName(file.display_name);
    setIsEditing(false);
  };

  const handleMove = async (folderId: number | null) => {
    try {
      await axios.put(`/storage-library/${file.id}/move`, {
        folder_id: folderId,
      });
      onMoveSuccess(file.id, folderId);
      setShowMoveDropdown(false);
      onAddToast('success', 'File moved successfully.');
    } catch (error) {
      console.error(error);
      onAddToast('error', 'Failed to move file.');
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <div className="bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl p-4 flex items-center justify-between gap-4 transition-all shadow-sm">
      {/* Left side: Checkbox, Icon, File Details */}
      <div className="flex items-center space-x-4 min-w-0 flex-1">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelectToggle(file.id, e.target.checked)}
          className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-800 h-5 w-5 cursor-pointer"
        />

        {/* PDF Icon */}
        <div className="p-2 bg-slate-900 rounded-lg text-red-500 border border-slate-700 flex-shrink-0">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
            />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 15h6M9 11h6" />
          </svg>
        </div>

        {/* Text details or inline rename input */}
        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="flex items-center gap-2 max-w-full">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={isSaving}
                className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-full max-w-[200px] sm:max-w-xs"
                maxLength={100}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleRenameConfirm();
                  if (e.key === 'Escape') handleCancel();
                }}
              />
              <button
                onClick={handleRenameConfirm}
                disabled={isSaving}
                className="p-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors cursor-pointer"
                title="Save"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                </svg>
              </button>
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition-colors cursor-pointer"
                title="Cancel"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          ) : (
            <h4
              className="text-slate-100 font-semibold text-sm sm:text-base truncate cursor-pointer hover:text-indigo-400 select-none"
              onClick={() => setIsEditing(true)}
              title="Click to rename"
            >
              {file.display_name}
            </h4>
          )}

          <p className="text-slate-500 text-xs truncate mt-0.5" title={file.filename}>
            {file.filename}
          </p>

          <p className="text-slate-400 text-xs mt-1.5 font-medium flex items-center gap-1.5">
            <span>{formatDate(file.created_at)}</span>
            <span className="text-slate-600">·</span>
            <span>{formatFileSize(file.file_size)}</span>
          </p>
        </div>
      </div>

      {/* Right side: Action Buttons */}
      <div className="flex items-center space-x-2 flex-shrink-0 relative" ref={dropdownRef}>
        {/* View PDF Button (Sky) */}
        <button
          onClick={() => window.open(file.url, '_blank')}
          className="p-2 bg-slate-900 border border-slate-700 hover:border-sky-900/50 hover:bg-sky-950/20 text-slate-400 hover:text-sky-400 rounded-xl transition-all cursor-pointer"
          title="View in new tab"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </button>

        {/* Move PDF Button (Violet) */}
        <button
          onClick={() => setShowMoveDropdown(!showMoveDropdown)}
          className="p-2 bg-slate-900 border border-slate-700 hover:border-violet-900/50 hover:bg-violet-950/20 text-slate-400 hover:text-violet-400 rounded-xl transition-all cursor-pointer"
          title="Move to folder"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9l-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </button>

        {/* Move Dropdown Menu */}
        {showMoveDropdown && (
          <div className="absolute right-0 top-10 bg-slate-950 border border-slate-750 rounded-xl shadow-xl py-1.5 z-20 min-w-[180px] max-h-[220px] overflow-y-auto">
            <div className="px-3 py-1 text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-900 mb-1">
              Select Destination
            </div>
            <button
              onClick={() => handleMove(null)}
              className="w-full text-left px-3 py-2 hover:bg-slate-900 text-xs font-semibold text-slate-300 hover:text-indigo-400 transition-colors flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              <span>Root Level</span>
            </button>
            {folders.map((f) => (
              <button
                key={f.id}
                onClick={() => handleMove(f.id)}
                disabled={file.folder_id === f.id}
                className={`w-full text-left px-3 py-2 hover:bg-slate-900 text-xs transition-colors flex items-center gap-1.5 truncate ${
                  file.folder_id === f.id ? 'text-slate-600 cursor-default hover:bg-transparent' : 'text-slate-300 hover:text-yellow-400'
                }`}
              >
                <svg className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                <span className="truncate">{f.name}</span>
              </button>
            ))}
          </div>
        )}

        {!isEditing && (
          <button
            onClick={() => setIsEditing(true)}
            className="p-2 bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-slate-100 rounded-xl transition-all cursor-pointer"
            title="Rename"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
          </button>
        )}

        <a
          href={`/storage-library/${file.id}/download`}
          className="p-2 bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-slate-100 rounded-xl transition-all flex items-center justify-center cursor-pointer"
          title="Download PDF"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
            />
          </svg>
        </a>

        {/* Archive Button (Slate color, replaces trash delete) */}
        <button
          onClick={() => onArchive(file.id)}
          className="p-2 bg-slate-900 border border-slate-700 hover:border-slate-600 text-slate-400 hover:text-slate-100 rounded-xl transition-all cursor-pointer"
          title="Archive PDF"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
