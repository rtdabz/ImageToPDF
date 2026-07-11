import React, { useState } from 'react';
import axios from 'axios';
import { Link, router } from '@inertiajs/react';
import { Folder } from '../types';

interface MergePanelProps {
  selectedIds: number[];
  folders: Folder[];
  onAddToast: (type: 'success' | 'error', message: React.ReactNode) => void;
}

export default function MergePanel({ selectedIds, folders, onAddToast }: MergePanelProps) {
  const [isMerging, setIsMerging] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedFolderId, setSelectedFolderId] = useState<number | null>(null);
  const [browsingFolderId, setBrowsingFolderId] = useState<number | null>(null);
  const [pdfName, setPdfName] = useState('');

  // Inline folder creation states
  const [isCreatingNewFolder, setIsCreatingNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isSubmittingFolder, setIsSubmittingFolder] = useState(false);

  // PDF Configuration States
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'original'>('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape' | 'auto'>('portrait');
  const [margin, setMargin] = useState<'none' | 'thin' | 'thick'>('none');
  const [imageFit, setImageFit] = useState<'contain' | 'fill' | 'original'>('contain');
  const [quality, setQuality] = useState<'low' | 'medium' | 'high' | 'original'>('medium');
  const [showSettings, setShowSettings] = useState(false);

  const handleMergeAndSave = () => {
    if (selectedIds.length === 0) return;

    setIsModalOpen(false);

    router.post(
      '/images/merge',
      {
        image_ids: selectedIds,
        folder_id: selectedFolderId,
        display_name: pdfName.trim() || null,
        page_size: pageSize,
        orientation: orientation,
        margin: margin,
        image_fit: imageFit,
        quality: quality,
      },
      {
        onStart: () => {
          setIsMerging(true);
        },
        onSuccess: () => {
          const destName = selectedFolderId
            ? (folders.find((f) => f.id === selectedFolderId)?.name || 'Folder')
            : 'Root Level';

          onAddToast('success', `PDF saved to ${destName}!`);
          onAddToast(
            'success',
            <div className="flex flex-col gap-1">
              <span>PDF saved to Storage Library!</span>
              <Link
                href="/storage-library"
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold underline flex items-center gap-0.5"
              >
                View Storage →
              </Link>
            </div>
          );

          // Reset form states
          setPdfName('');
          setSelectedFolderId(null);
          setBrowsingFolderId(null);
          setIsCreatingNewFolder(false);
          setNewFolderName('');
          setPageSize('a4');
          setOrientation('portrait');
          setMargin('none');
          setImageFit('contain');
          setQuality('medium');
          setShowSettings(false);
        },
        onError: () => {
          onAddToast('error', 'Failed to merge PDF.');
        },
        onFinish: () => {
          setIsMerging(false);
        },
      }
    );
  };

  const handleMergeButtonClick = () => {
    if (selectedIds.length === 0) return;
    setIsModalOpen(true);
    setSelectedFolderId(null);
    setBrowsingFolderId(null);
    setIsCreatingNewFolder(false);
    setNewFolderName('');
  };

  const handleCreateFolderInline = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    setIsSubmittingFolder(true);
    router.post(
      '/folders',
      {
        name: newFolderName.trim(),
        parent_id: browsingFolderId,
      },
      {
        onSuccess: () => {
          setIsCreatingNewFolder(false);
          setNewFolderName('');
          onAddToast('success', 'Folder created successfully.');
        },
        onError: (errs) => {
          const msg = errs.name || 'Failed to create folder.';
          onAddToast('error', msg);
        },
        onFinish: () => {
          setIsSubmittingFolder(false);
        },
      }
    );
  };

  const isEnabled = selectedIds.length > 0;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col gap-6 shadow-md transition-all">
      {/* Top Bar with actions */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full">
        <div className="flex items-center space-x-3 w-full sm:w-auto">
          <div className="p-3 bg-indigo-950/50 text-indigo-400 rounded-xl border border-indigo-500/20">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h3 className="text-slate-100 font-semibold text-base">Merge Selection</h3>
            <p className="text-slate-405 text-sm mt-0.5 font-medium">
              {selectedIds.length === 0
                ? 'Select images below to merge them'
                : `${selectedIds.length} image${selectedIds.length > 1 ? 's' : ''} selected`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* PDF Settings Toggle Button */}
          <button
            onClick={() => setShowSettings(!showSettings)}
            disabled={!isEnabled}
            className={`w-full sm:w-auto px-4 py-3 rounded-xl font-semibold text-sm border flex items-center justify-center gap-2 transition-all cursor-pointer ${
              showSettings 
                ? 'bg-indigo-950/40 border-indigo-500 text-indigo-300 shadow-md'
                : isEnabled 
                  ? 'bg-slate-700/50 hover:bg-slate-700 border-slate-650 text-slate-200' 
                  : 'bg-slate-800/10 border-slate-800 text-slate-600 cursor-not-allowed'
            }`}
            title="Configure Page Settings (Size, Orientation, Margins, Compression)"
          >
            <svg className={`w-4 h-4 transition-transform duration-300 ${showSettings ? 'rotate-180 text-indigo-400' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span>Options</span>
          </button>

          {/* Merge Trigger Button */}
          <button
            onClick={handleMergeButtonClick}
            disabled={!isEnabled || isMerging}
            className={`w-full sm:w-auto px-6 py-3 rounded-xl font-semibold text-sm flex items-center justify-center space-x-2 transition-all duration-300 ${
              isEnabled && !isMerging
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/30 cursor-pointer active:scale-95'
                : 'bg-slate-700/50 text-slate-500 cursor-not-allowed border border-slate-700'
            }`}
          >
            {isMerging ? (
              <>
                <svg className="animate-spin h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Generating PDF...</span>
              </>
            ) : (
              <>
                <span>Merge to PDF</span>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>

      {/* PDF Dynamic Settings Drawer (Collapsible) */}
      {isEnabled && showSettings && (
        <div className="border-t border-slate-700/60 pt-5 mt-1 animate-slide-in grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 text-left">
          {/* Option 1: Page Size */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Page Size</label>
            <div className="flex flex-col bg-slate-900/50 border border-slate-750 p-1 rounded-xl gap-1">
              {[
                { value: 'a4', label: 'A4 Size' },
                { value: 'letter', label: 'US Letter' },
                { value: 'original', label: 'Fit to Image' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setPageSize(opt.value as any);
                    if (opt.value === 'original') {
                      setOrientation('portrait');
                    }
                  }}
                  className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-left ${
                    pageSize === opt.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Option 2: Orientation */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Orientation</label>
            <div className="flex flex-col bg-slate-900/50 border border-slate-750 p-1 rounded-xl gap-1">
              {[
                { value: 'portrait', label: 'Portrait' },
                { value: 'landscape', label: 'Landscape' },
                { value: 'auto', label: 'Auto Rotate' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setOrientation(opt.value as any)}
                  disabled={pageSize === 'original'}
                  className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-left ${
                    pageSize === 'original'
                      ? 'text-slate-600 bg-transparent cursor-not-allowed opacity-30'
                      : orientation === opt.value
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {opt.label} {pageSize === 'original' ? '(N/A)' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* Option 3: Margins */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Margins</label>
            <div className="flex flex-col bg-slate-900/50 border border-slate-750 p-1 rounded-xl gap-1">
              {[
                { value: 'none', label: 'None (0px)' },
                { value: 'thin', label: 'Thin (10mm)' },
                { value: 'thick', label: 'Thick (25mm)' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setMargin(opt.value as any)}
                  className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-left ${
                    margin === opt.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Option 4: Image Fit */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Image Fit</label>
            <div className="flex flex-col bg-slate-900/50 border border-slate-750 p-1 rounded-xl gap-1">
              {[
                { value: 'contain', label: 'Fit Inside Page' },
                { value: 'fill', label: 'Stretch to Page' },
                { value: 'original', label: 'Capped Original' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setImageFit(opt.value as any)}
                  className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-left ${
                    imageFit === opt.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Option 5: Compression / Quality */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">File Quality</label>
            <div className="flex flex-col bg-slate-900/50 border border-slate-750 p-1 rounded-xl gap-1">
              {[
                { value: 'low', label: 'Low (Small Size)' },
                { value: 'medium', label: 'Medium (Balanced)' },
                { value: 'high', label: 'High (Detailed)' },
                { value: 'original', label: 'Maximum' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setQuality(opt.value as any)}
                  className={`text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors cursor-pointer text-left ${
                    quality === opt.value
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}


      {/* "Save PDF To" Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-300">
          <div className="bg-slate-800 border border-slate-700 w-full max-w-lg p-6 rounded-2xl shadow-2xl mx-4 text-left flex flex-col">
            
            {/* Modal Header Area */}
            <div className="flex items-center justify-between mb-4 border-b border-slate-700/40 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-100 mb-0.5">
                  {isCreatingNewFolder ? 'Create New Folder' : 'Where do you want to save this PDF?'}
                </h3>
                <p className="text-slate-400 text-xs">
                  {isCreatingNewFolder
                    ? `Create folder inside ${
                        browsingFolderId
                          ? `"${folders.find((f) => f.id === browsingFolderId)?.name || 'Folder'}"`
                          : 'Root Level'
                      }`
                    : 'Choose a folder or save to root level'}
                </p>
              </div>
              {!isCreatingNewFolder && (
                <button
                  type="button"
                  onClick={() => setIsCreatingNewFolder(true)}
                  className="px-3 py-1.5 bg-slate-700/60 hover:bg-slate-750 text-slate-200 hover:text-white font-semibold text-xs rounded-xl transition-all cursor-pointer flex items-center gap-1.5 border border-slate-650"
                  title="Create new folder at current level"
                >
                  <svg className="w-3.5 h-3.5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                  <span>New Folder</span>
                </button>
              )}
            </div>

            {isCreatingNewFolder ? (
              /* Inline Folder Creation Form */
              <form onSubmit={handleCreateFolderInline} className="space-y-4 mb-3">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Folder Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Homework, Project Drafts"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                    disabled={isSubmittingFolder}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                    maxLength={100}
                    autoFocus
                  />
                </div>
                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-700/30">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreatingNewFolder(false);
                      setNewFolderName('');
                    }}
                    disabled={isSubmittingFolder}
                    className="px-4 py-2.5 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingFolder || !newFolderName.trim()}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmittingFolder ? 'Creating...' : 'Create Folder'}
                  </button>
                </div>
              </form>
            ) : (
              /* Standard Folder Selector & Merge Form */
              <>
                {/* Folder selection list */}
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 mb-5 select-none scrollbar-thin">
                  {/* Back Button (if browsing a folder) */}
                  {browsingFolderId !== null && (() => {
                    const currentBrowsingFolder = folders.find((f) => f.id === browsingFolderId);
                    const parentFolderId = currentBrowsingFolder ? currentBrowsingFolder.parent_id : null;
                    const parentFolder = parentFolderId ? folders.find((f) => f.id === parentFolderId) : null;
                    return (
                      <div
                        onClick={() => setBrowsingFolderId(parentFolderId || null)}
                        className="flex items-center space-x-3 p-2.5 rounded-xl border border-dashed border-slate-700 bg-slate-900/20 hover:bg-slate-900/40 text-slate-450 hover:text-slate-200 transition-all cursor-pointer mb-3"
                      >
                        <div className="p-1.5 bg-slate-900 rounded-lg text-slate-400 border border-slate-750 flex-shrink-0">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                          </svg>
                        </div>
                        <span className="text-xs font-semibold">
                          Back to {parentFolder ? parentFolder.name : 'Root Level'}
                        </span>
                      </div>
                    );
                  })()}

                  {/* Top Option: "Root Level" or "Save in [Current]" */}
                  {browsingFolderId === null ? (
                    <div
                      onClick={() => setSelectedFolderId(null)}
                      className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
                        selectedFolderId === null
                          ? 'bg-indigo-950/40 border-indigo-500 shadow-md'
                          : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="p-2 bg-slate-900 rounded-lg text-slate-500 border border-slate-750 flex-shrink-0">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      </div>
                      <div className="flex-1">
                        <span className="text-slate-200 font-bold text-sm">Root Level</span>
                      </div>
                    </div>
                  ) : (() => {
                    const currentBrowsingFolder = folders.find((f) => f.id === browsingFolderId);
                    return currentBrowsingFolder ? (
                      <div
                        onClick={() => setSelectedFolderId(browsingFolderId)}
                        className={`flex items-center space-x-3 p-3 rounded-xl border transition-all cursor-pointer ${
                          selectedFolderId === browsingFolderId
                            ? 'bg-indigo-950/40 border-indigo-500 shadow-md'
                            : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="p-2 bg-slate-900 rounded-lg text-indigo-400 border border-slate-750 flex-shrink-0">
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                        <div className="flex-1">
                          <span className="text-slate-200 font-bold text-sm block">Save in "{currentBrowsingFolder.name}"</span>
                        </div>
                      </div>
                    ) : null;
                  })()}

                  {/* Folders/Subfolders List */}
                  {(() => {
                    const foldersToDisplay = folders.filter(
                      (f) => (browsingFolderId === null ? !f.parent_id : f.parent_id === browsingFolderId)
                    );

                    if (foldersToDisplay.length === 0) {
                      return (
                        <div className="text-slate-550 text-xs py-6 text-center italic">
                          No subfolders inside
                        </div>
                      );
                    }

                    return foldersToDisplay.map((folder) => {
                      const hasSubfolders = folders.some((f) => f.parent_id === folder.id);
                      return (
                        <div
                          key={folder.id}
                          onClick={() => setSelectedFolderId(folder.id)}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                            selectedFolderId === folder.id
                              ? 'bg-indigo-950/40 border-indigo-500 shadow-md'
                              : 'bg-slate-900/40 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center space-x-3 min-w-0 flex-1">
                            <div className="p-2 bg-slate-900 rounded-lg text-yellow-500 border border-slate-750 flex-shrink-0">
                              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                              </svg>
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-slate-200 font-bold text-sm block truncate">{folder.name}</span>
                              <span className="text-[10px] text-slate-500 font-medium mt-0.5 block">
                                {folder.files_count || 0} file(s) inside
                              </span>
                            </div>
                          </div>

                          {/* Browse inside button */}
                          {hasSubfolders && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setBrowsingFolderId(folder.id);
                              }}
                              className="p-2 hover:bg-slate-850 text-slate-400 hover:text-slate-200 rounded-xl transition-colors flex items-center justify-center ml-2 border border-transparent hover:border-slate-700"
                              title={`Browse inside ${folder.name}`}
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </button>
                          )}
                        </div>
                      );
                    });
                  })()}
                </div>

                {/* Optional Input Field */}
                <div className="space-y-1.5 mb-6">
                  <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    PDF Name (optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Leave blank for auto-generated name"
                    value={pdfName}
                    onChange={(e) => setPdfName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                    maxLength={100}
                  />
                </div>

                {/* Buttons */}
                <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-700/50">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setPdfName('');
                      setSelectedFolderId(null);
                      setBrowsingFolderId(null);
                      setIsCreatingNewFolder(false);
                      setNewFolderName('');
                    }}
                    className="px-4 py-2.5 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleMergeAndSave}
                    disabled={selectedIds.length === 0}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer shadow-lg shadow-indigo-900/20"
                  >
                    Merge & Save
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
