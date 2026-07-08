import React, { useState } from 'react';
import axios from 'axios';
import { Folder } from '../types';
import { Link } from '@inertiajs/react';

interface FolderCardProps {
  folder: Folder;
  onRenameSuccess: (id: number, newName: string) => void;
  onArchive: (id: number) => void;
  onAddToast: (type: 'success' | 'error', message: React.ReactNode) => void;
}

export default function FolderCard({
  folder,
  onRenameSuccess,
  onArchive,
  onAddToast,
}: FolderCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(folder.name);
  const [isSaving, setIsSaving] = useState(false);

  const handleRenameConfirm = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!editName.trim()) {
      onAddToast('error', 'Folder name cannot be empty.');
      return;
    }
    if (editName.length > 100) {
      onAddToast('error', 'Folder name cannot exceed 100 characters.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await axios.put(`/folders/${folder.id}/rename`, {
        name: editName,
      });
      if (response.data.success) {
        onRenameSuccess(folder.id, response.data.name);
        setIsEditing(false);
        onAddToast('success', 'Folder renamed successfully.');
      }
    } catch (error: any) {
      console.error(error);
      const errMsg = error.response?.data?.errors?.name?.[0] || 'Failed to rename folder.';
      onAddToast('error', errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditName(folder.name);
    setIsEditing(false);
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
    <div className="group bg-slate-800 border border-slate-700 hover:border-slate-600 rounded-xl p-5 flex flex-col justify-between transition-all min-h-[160px] relative shadow-sm hover:shadow-md">
      {/* Absolute Hover Action Buttons */}
      {!isEditing && (
        <div className="absolute top-3 right-3 flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900/90 border border-slate-700/50 p-1 rounded-lg backdrop-blur-sm z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsEditing(true);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800 transition-all cursor-pointer"
            title="Rename Folder"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onArchive(folder.id);
            }}
            className="p-1.5 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800 transition-all cursor-pointer"
            title="Archive Folder"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Main folder content */}
      <div className="flex-1 flex flex-col justify-start">
        {/* Large Folder Icon */}
        <div className="text-yellow-500 mb-2">
          <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
            />
          </svg>
        </div>

        {isEditing ? (
          <div className="flex items-center gap-1.5 mt-1 max-w-full" onClick={(e) => e.stopPropagation()}>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              disabled={isSaving}
              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-full"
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
              className="p-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md transition-colors flex-shrink-0 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <button
              onClick={handleCancel}
              disabled={isSaving}
              className="p-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-md transition-colors flex-shrink-0 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        ) : (
          <Link
            href={`/storage-library/folder/${folder.id}`}
            className="text-slate-100 font-bold truncate text-base hover:text-indigo-400 transition-colors block cursor-pointer"
            title={folder.name}
          >
            {folder.name}
          </Link>
        )}
      </div>

      {/* Footer Info */}
      <div className="mt-4 border-t border-slate-700/50 pt-2 flex items-center justify-between text-[11px] text-slate-400 font-medium">
        <span>{folder.files_count || 0} file{folder.files_count !== 1 ? 's' : ''}</span>
        <span>{formatDate(folder.created_at)}</span>
      </div>
    </div>
  );
}
