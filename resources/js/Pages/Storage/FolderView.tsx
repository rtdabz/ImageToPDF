import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { MergedFile, Folder, ToastMessage } from '../../types';
import StorageFileCard from '../../Components/StorageFileCard';
import FolderCard from '../../Components/FolderCard';
import Toast from '../../Components/Toast';
import ConfirmationModal from '../../Components/ConfirmationModal';
import axios from 'axios';

interface FolderViewProps {
  folder: Folder;
  subfolders: Folder[];
  files: MergedFile[];
  folders: Folder[];
  flash: {
    success?: string;
    error?: string;
  };
}

export default function FolderView({
  folder,
  subfolders: initialSubfolders,
  files: initialFiles,
  folders,
  flash,
}: FolderViewProps) {
  const [files, setFiles] = useState<MergedFile[]>(initialFiles);
  const [subfolders, setSubfolders] = useState<Folder[]>(initialSubfolders || []);
  const [folderName, setFolderName] = useState(folder.name);
  const [isEditingFolder, setIsEditingFolder] = useState(false);
  const [editFolderName, setEditFolderName] = useState(folder.name);
  const [isSavingFolderName, setIsSavingFolderName] = useState(false);
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc'>('date_desc');

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isBulkMoveModalOpen, setIsBulkMoveModalOpen] = useState(false);

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const getBreadcrumbs = () => {
    const crumbs: { id: number | null; name: string }[] = [];
    let current: Folder | undefined = folder;
    while (current) {
      crumbs.unshift({ id: current.id, name: current.name });
      const parentId = current.parent_id;
      current = parentId ? folders.find((f) => f.id === parentId) : undefined;
    }
    crumbs.unshift({ id: null, name: 'Storage Library' });
    return crumbs;
  };

  const breadcrumbs = getBreadcrumbs();

  const addToast = (type: 'success' | 'error', message: React.ReactNode) => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const closeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    setFiles(initialFiles);
  }, [initialFiles]);

  useEffect(() => {
    setSubfolders(initialSubfolders || []);
  }, [initialSubfolders]);

  useEffect(() => {
    if (flash?.success) {
      addToast('success', flash.success);
    }
    if (flash?.error) {
      addToast('error', flash.error);
    }
  }, [flash]);

  const handleSelectToggle = (id: number, checked: boolean) => {
    setSelectedIds((prev) => {
      if (checked) {
        return [...prev, id];
      } else {
        return prev.filter((selectedId) => selectedId !== id);
      }
    });
  };

  const sortedFiles = [...files].sort((a, b) => {
    if (sortBy === 'date_desc') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sortBy === 'date_asc') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    if (sortBy === 'name_asc') return a.display_name.localeCompare(b.display_name);
    if (sortBy === 'name_desc') return b.display_name.localeCompare(a.display_name);
    if (sortBy === 'size_desc') return (b.file_size || 0) - (a.file_size || 0);
    if (sortBy === 'size_asc') return (a.file_size || 0) - (b.file_size || 0);
    return 0;
  });

  const handleSelectAllToggle = (checked: boolean) => {
    if (checked) {
      setSelectedIds(sortedFiles.map((f) => f.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleFileRenameSuccess = (id: number, newName: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, display_name: newName } : f))
    );
  };

  const handleFileMoveSuccess = (fileId: number, targetFolderId: number | null) => {
    // If moved away from this folder, remove from view
    if (targetFolderId !== folder.id) {
      setFiles((prev) => prev.filter((f) => f.id !== fileId));
      setSelectedIds((prev) => prev.filter((id) => id !== fileId));
    }
  };

  const handleFolderRenameSuccess = (id: number, newName: string) => {
    setSubfolders((prev) =>
      prev.map((f) => (f.id === id ? { ...f, name: newName } : f))
    );
  };

  const handleArchiveFile = (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Archive PDF',
      message: 'Archive this PDF? You can restore it later from the Archive.',
      confirmText: 'Archive',
      cancelText: 'Cancel',
      type: 'warning',
      onConfirm: () => {
        router.put(
          `/storage-library/${id}/archive`,
          {},
          {
            onSuccess: () => {
              setFiles((prev) => prev.filter((f) => f.id !== id));
              setSelectedIds((prev) => prev.filter((selectedId) => selectedId !== id));
            },
            onError: () => {
              addToast('error', 'Failed to archive the file.');
            },
          }
        );
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleArchiveFolder = (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Archive Folder',
      message: 'Archive this folder? All PDFs inside will also be archived.',
      confirmText: 'Archive Folder',
      cancelText: 'Cancel',
      type: 'warning',
      onConfirm: () => {
        router.put(
          `/folders/${id}/archive`,
          {},
          {
            onSuccess: () => {
              setSubfolders((prev) => prev.filter((f) => f.id !== id));
            },
            onError: () => {
              addToast('error', 'Failed to archive the folder.');
            },
          }
        );
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;

    setConfirmModal({
      isOpen: true,
      title: 'Bulk Delete PDFs',
      message: `Are you sure you want to permanently delete the ${selectedIds.length} selected PDF files? This action cannot be undone.`,
      confirmText: 'Delete Selected',
      cancelText: 'Cancel',
      type: 'danger',
      onConfirm: () => {
        router.post(
          '/storage-library/bulk-delete',
          { ids: selectedIds },
          {
            onSuccess: () => {
              setSelectedIds([]);
              addToast('success', 'Selected files deleted successfully.');
            },
            onError: () => {
              addToast('error', 'Failed to delete selected files.');
            },
          }
        );
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleBulkMove = (targetFolderId: number | null) => {
    if (selectedIds.length === 0) return;

    router.post(
      '/storage-library/bulk-move',
      {
        ids: selectedIds,
        folder_id: targetFolderId,
      },
      {
        onSuccess: () => {
          setSelectedIds([]);
          setIsBulkMoveModalOpen(false);
          addToast('success', 'Selected files moved successfully.');
        },
        onError: () => {
          addToast('error', 'Failed to move selected files.');
        },
      }
    );
  };

  const handleFolderRename = async () => {
    if (!editFolderName.trim()) {
      addToast('error', 'Folder name cannot be empty.');
      return;
    }
    if (editFolderName.length > 100) {
      addToast('error', 'Folder name cannot exceed 100 characters.');
      return;
    }

    setIsSavingFolderName(true);
    try {
      const response = await axios.put(`/folders/${folder.id}/rename`, {
        name: editFolderName,
      });
      if (response.data.success) {
        setFolderName(response.data.name);
        setIsEditingFolder(false);
        addToast('success', 'Folder renamed successfully.');
      }
    } catch (error: any) {
      console.error(error);
      const msg = error.response?.data?.errors?.name?.[0] || 'Failed to rename folder.';
      addToast('error', msg);
    } finally {
      setIsSavingFolderName(false);
    }
  };

  const handleCancelFolderRename = () => {
    setEditFolderName(folderName);
    setIsEditingFolder(false);
  };

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) {
      addToast('error', 'Folder name cannot be empty.');
      return;
    }
    if (newFolderName.length > 100) {
      addToast('error', 'Folder name cannot exceed 100 characters.');
      return;
    }

    setIsCreatingFolder(true);
    router.post(
      '/folders',
      { name: newFolderName, parent_id: folder.id },
      {
        onSuccess: () => {
          setIsNewFolderModalOpen(false);
          setNewFolderName('');
          addToast('success', 'Subfolder created successfully.');
        },
        onError: (errs) => {
          const msg = errs.name || 'Failed to create folder.';
          addToast('error', msg);
        },
        onFinish: () => {
          setIsCreatingFolder(false);
        },
      }
    );
  };

  const isAllSelected = sortedFiles.length > 0 && sortedFiles.every((f) => selectedIds.includes(f.id));

  return (
    <>
      <Head title={`${folderName} - Storage Folder`} />

      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
        {/* Sticky Header Navbar */}
        <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3 group cursor-pointer">
              <div className="p-2.5 bg-indigo-600 group-hover:bg-indigo-500 rounded-xl text-white shadow-md shadow-indigo-900/30 transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white group-hover:text-indigo-300 transition-colors">
                  SnapPDF
                </h1>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">LAN-ready · No internet needed</p>
              </div>
            </Link>
            <div className="flex items-center space-x-6">
              <nav className="flex space-x-4">
                <Link
                  href="/"
                  className="text-sm font-semibold transition-colors duration-200 py-1 text-slate-400 hover:text-slate-200"
                >
                  Merge Images
                </Link>
                <Link
                  href="/storage-library"
                  className="text-sm font-semibold transition-colors duration-200 py-1 text-indigo-400 border-b-2 border-indigo-500"
                >
                  Storage Library
                </Link>
              </nav>
              <div className="hidden sm:flex items-center space-x-2 text-slate-400 text-sm">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <span>LAN Server Online</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-6">
          {/* Interactive Breadcrumb Navigation Trail */}
          <nav className="flex items-center space-x-2 text-sm font-semibold text-slate-400 select-none pb-1.5 border-b border-slate-800/40">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id ?? 'root'}>
                {idx > 0 && (
                  <svg className="w-4 h-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                  </svg>
                )}
                {idx === breadcrumbs.length - 1 ? (
                  <span className="text-indigo-400 font-bold">{crumb.name}</span>
                ) : (
                  <Link
                    href={crumb.id ? `/storage-library/folder/${crumb.id}` : '/storage-library'}
                    className="hover:text-slate-200 transition-colors cursor-pointer flex items-center gap-1 text-slate-450"
                  >
                    {idx === 0 && (
                      <svg className="w-4 h-4 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                    )}
                    <span>{crumb.name}</span>
                  </Link>
                )}
              </React.Fragment>
            ))}
          </nav>

          {/* Folder Header */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div className="flex items-center space-x-3 flex-1 min-w-0">
              <svg className="w-8 h-8 text-yellow-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                />
              </svg>
              {isEditingFolder ? (
                <div className="flex items-center gap-2 flex-1 max-w-md">
                  <input
                    type="text"
                    value={editFolderName}
                    onChange={(e) => setEditFolderName(e.target.value)}
                    disabled={isSavingFolderName}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-lg font-bold text-slate-100 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 w-full"
                    maxLength={100}
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleFolderRename();
                      if (e.key === 'Escape') handleCancelFolderRename();
                    }}
                  />
                  <button
                    onClick={handleFolderRename}
                    disabled={isSavingFolderName}
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors cursor-pointer"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    onClick={handleCancelFolderRename}
                    disabled={isSavingFolderName}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3 min-w-0">
                  <h2 className="text-2xl font-bold text-slate-100 truncate">{folderName}</h2>
                  <button
                    onClick={() => setIsEditingFolder(true)}
                    className="p-1.5 bg-slate-800 border border-slate-700 hover:border-slate-650 hover:bg-slate-750 text-slate-400 hover:text-slate-100 rounded-lg transition-all cursor-pointer flex-shrink-0"
                    title="Rename Folder"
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
                </div>
              )}
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsNewFolderModalOpen(true)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-900/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                </svg>
                <span>New Folder</span>
              </button>

              <div className="text-slate-500 text-xs font-semibold">
                {files.length} file{files.length !== 1 ? 's' : ''} inside
              </div>
            </div>
          </div>

          {/* Subfolders Grid */}
          {subfolders.length > 0 && (
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-slate-300 flex items-center gap-2">
                <svg className="w-5 h-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                  />
                </svg>
                <span>Subfolders</span>
              </h3>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {subfolders.map((sub) => (
                  <FolderCard
                    key={sub.id}
                    folder={sub}
                    onRenameSuccess={handleFolderRenameSuccess}
                    onArchive={handleArchiveFolder}
                    onAddToast={addToast}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Files List */}
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h3 className="text-lg font-semibold text-slate-300 flex items-center gap-2">
                <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <span>Files</span>
              </h3>
              {files.length > 0 && (
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="bg-slate-950/40 border border-slate-800 rounded-xl py-2 pl-3 pr-8 text-slate-450 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-xs cursor-pointer appearance-none"
                  >
                    <option value="date_desc">Date: Newest First</option>
                    <option value="date_asc">Date: Oldest First</option>
                    <option value="name_asc">Name: A to Z</option>
                    <option value="name_desc">Name: Z to A</option>
                    <option value="size_desc">Size: Largest First</option>
                    <option value="size_asc">Size: Smallest First</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-500">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Bulk Action Panel for selected files */}
            {selectedIds.length > 0 && (
              <div className="bg-indigo-950/20 border border-indigo-900/50 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-md mb-4">
                <div className="text-sm font-semibold text-indigo-300">
                  {selectedIds.length} file{selectedIds.length > 1 ? 's' : ''} selected
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setIsBulkMoveModalOpen(true)}
                    className="w-full sm:w-auto px-4 py-2 bg-slate-800 hover:bg-slate-750 text-slate-350 hover:text-slate-200 text-xs font-bold rounded-lg border border-slate-700 hover:border-slate-650 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9l-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    <span>Bulk Move</span>
                  </button>
                  <button
                    onClick={handleBulkDelete}
                    className="w-full sm:w-auto px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                    <span>Bulk Delete</span>
                  </button>
                </div>
              </div>
            )}

            {sortedFiles.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center space-x-3 px-4 py-2 border-b border-slate-800">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={(e) => handleSelectAllToggle(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-800 h-5 w-5 cursor-pointer"
                    id="select-all"
                  />
                  <label htmlFor="select-all" className="text-slate-400 text-sm font-semibold cursor-pointer select-none">
                    Select All ({sortedFiles.length} file{sortedFiles.length > 1 ? 's' : ''})
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  {sortedFiles.map((file) => (
                    <StorageFileCard
                      key={file.id}
                      file={file}
                      isSelected={selectedIds.includes(file.id)}
                      folders={folders}
                      onSelectToggle={handleSelectToggle}
                      onRenameSuccess={handleFileRenameSuccess}
                      onMoveSuccess={handleFileMoveSuccess}
                      onArchive={handleArchiveFile}
                      onAddToast={addToast}
                    />
                  ))}
                </div>
              </div>
            ) : (
              /* Empty State Container */
              <div className="flex flex-col items-center justify-center border border-slate-800 bg-slate-950/20 rounded-2xl p-16 text-center">
                <div className="p-4 bg-slate-800/50 text-slate-650 rounded-full border border-slate-750 mb-4">
                  <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9l-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                </div>
                <h3 className="text-slate-200 font-semibold text-lg">No files in this folder yet</h3>
                <p className="text-slate-500 text-sm mt-2 max-w-xs mx-auto">
                  You can move files here from the root level of the Storage Library.
                </p>
              </div>
            )}
          </section>
        </main>

        {/* Footer Area */}
        <footer className="border-t border-slate-800 bg-slate-950/50 py-4 text-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SnapPDF. Run on XAMPP LAN environment.</p>
        </footer>

        {/* Floating Toast Notification Stack */}
        <div className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 pointer-events-none">
          {toasts.map((toast) => (
            <div key={toast.id} className="pointer-events-auto">
              <Toast toast={toast} onClose={closeToast} />
            </div>
          ))}
        </div>

        {/* Custom Confirmation Alert Dialog */}
        <ConfirmationModal
          isOpen={confirmModal.isOpen}
          title={confirmModal.title}
          message={confirmModal.message}
          confirmText={confirmModal.confirmText}
          cancelText={confirmModal.cancelText}
          type={confirmModal.type}
          onConfirm={confirmModal.onConfirm}
          onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        />

        {/* Bulk Move Modal */}
        {isBulkMoveModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-slate-800 border border-slate-700 w-full max-w-md p-6 rounded-2xl shadow-xl mx-4 text-left">
              <h3 className="text-lg font-bold text-slate-100 mb-2">Move Selected Files</h3>
              <p className="text-slate-400 text-xs mb-4">
                Select a folder below to move the {selectedIds.length} selected files.
              </p>
              
              <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 mb-5 select-none scrollbar-thin">
                {/* Root level option */}
                <button
                  onClick={() => handleBulkMove(null)}
                  disabled={folder.parent_id === null}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center space-x-3 ${
                    folder.parent_id === null
                      ? 'border-slate-800 bg-slate-900/10 cursor-default opacity-40'
                      : 'border-slate-700 bg-slate-900/40 hover:border-indigo-500 hover:bg-slate-900/60 cursor-pointer'
                  }`}
                >
                  <div className="p-2 bg-slate-900 rounded-lg text-slate-500 border border-slate-750 flex-shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <span className="text-slate-200 font-bold text-sm">Root Level {folder.parent_id === null ? '(Current)' : ''}</span>
                </button>

                {/* Folder list */}
                {folders.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => handleBulkMove(f.id)}
                    disabled={folder.id === f.id}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-center space-x-3 ${
                      folder.id === f.id
                        ? 'border-slate-800 bg-slate-900/10 cursor-default opacity-40'
                        : 'border-slate-700 bg-slate-900/40 hover:border-indigo-500 hover:bg-slate-900/60 cursor-pointer'
                    }`}
                  >
                    <div className="p-2 bg-slate-900 rounded-lg text-yellow-500 border border-slate-750 flex-shrink-0">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-slate-200 font-bold text-sm block truncate">{f.name} {folder.id === f.id ? '(Current)' : ''}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-slate-700/30">
                <button
                  type="button"
                  onClick={() => setIsBulkMoveModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* New Folder Modal (Centered Overlay) */}
        {isNewFolderModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm transition-all duration-300">
            <div className="bg-slate-800 border border-slate-700 w-full max-w-md p-6 rounded-2xl shadow-xl mx-4">
              <h3 className="text-lg font-bold text-slate-100 mb-2">Create New Folder</h3>
              <p className="text-slate-400 text-xs mb-4">
                Enter a folder name below to organize your generated PDFs.
              </p>
              <form onSubmit={handleCreateFolder} className="space-y-4">
                <input
                  type="text"
                  placeholder="e.g. Invoices, Homework"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  disabled={isCreatingFolder}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium"
                  maxLength={100}
                  autoFocus
                />
                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsNewFolderModalOpen(false);
                      setNewFolderName('');
                    }}
                    disabled={isCreatingFolder}
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-650 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingFolder || !newFolderName.trim()}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCreatingFolder ? 'Creating...' : 'Create Folder'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
