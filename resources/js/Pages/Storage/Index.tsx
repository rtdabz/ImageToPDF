import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { MergedFile, Folder, ToastMessage } from '../../types';
import StorageFileCard from '../../Components/StorageFileCard';
import FolderCard from '../../Components/FolderCard';
import Toast from '../../Components/Toast';
import ConfirmationModal from '../../Components/ConfirmationModal';
import { formatFileSize } from '../../utils/formatFileSize';

interface IndexProps {
  folders: Folder[];
  files: MergedFile[];
  flash: {
    success?: string;
    error?: string;
  };
}

export default function Index({ folders: initialFolders, files: initialFiles, flash }: IndexProps) {
  const [folders, setFolders] = useState<Folder[]>(initialFolders);
  const [files, setFiles] = useState<MergedFile[]>(initialFiles);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isNewFolderModalOpen, setIsNewFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'name_asc' | 'name_desc' | 'size_desc' | 'size_asc'>('date_desc');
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

  const addToast = (type: 'success' | 'error', message: React.ReactNode) => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const closeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    setFolders(initialFolders);
    setFiles(initialFiles);
  }, [initialFolders, initialFiles]);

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

  // Determine folders to display (all folders if searching, root folders if empty)
  const foldersToDisplay = searchQuery
    ? folders.filter((folder) =>
        folder.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : folders.filter((folder) => !folder.parent_id);

  // Determine files to display (all files if searching, root files if empty)
  const filesToDisplay = searchQuery
    ? files.filter((file) =>
        file.display_name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : files.filter((file) => file.folder_id === null);

  const sortedFiles = [...filesToDisplay].sort((a, b) => {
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

  const handleFolderRenameSuccess = (id: number, newName: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === id ? { ...f, name: newName } : f))
    );
  };

  const handleFileMoveSuccess = (fileId: number, folderId: number | null) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === fileId ? { ...f, folder_id: folderId } : f))
    );

    // Update counts locally
    setFolders((prev) =>
      prev.map((folder) => {
        const oldFile = files.find((f) => f.id === fileId);
        const wasInFolder = oldFile?.folder_id === folder.id;
        const isInFolder = folderId === folder.id;
        let diff = 0;
        if (isInFolder && !wasInFolder) diff = 1;
        if (!isInFolder && wasInFolder) diff = -1;
        return { ...folder, files_count: (folder.files_count || 0) + diff };
      })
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
              // Files/folders updated by Inertia reload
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

  const handleBulkMove = (folderId: number | null) => {
    if (selectedIds.length === 0) return;

    router.post(
      '/storage-library/bulk-move',
      {
        ids: selectedIds,
        folder_id: folderId,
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
      { name: newFolderName },
      {
        onSuccess: () => {
          setIsNewFolderModalOpen(false);
          setNewFolderName('');
          addToast('success', 'Folder created successfully.');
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

  const isAllSelected =
    sortedFiles.length > 0 &&
    sortedFiles.every((f) => selectedIds.includes(f.id));

  return (
    <>
      <Head title="Storage Library - Saved PDFs" />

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
          {/* Top Section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-100">Storage Library</h2>
              <p className="text-slate-400 text-sm mt-1">All your merged PDFs are saved here</p>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                onClick={() => setIsNewFolderModalOpen(true)}
                className="flex-1 sm:flex-none px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-900/30 transition-all cursor-pointer active:scale-95 flex items-center justify-center space-x-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"
                  />
                </svg>
                <span>New Folder</span>
              </button>

              <Link
                href="/archive"
                className="flex-1 sm:flex-none px-5 py-2.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-sm rounded-xl border border-slate-700 transition-all text-center flex items-center justify-center space-x-2"
              >
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                  />
                </svg>
                <span>Archive</span>
              </Link>
            </div>
          </div>

          {/* Dashboard Stats Section */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Stat 1: Total Documents */}
            <div className="bg-slate-950/20 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-sm backdrop-blur-md">
              <div>
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Total PDFs</span>
                <span className="text-2xl font-extrabold text-slate-100 mt-1 block">{files.length}</span>
              </div>
              <div className="p-3 bg-indigo-950/30 text-indigo-400 border border-indigo-900/20 rounded-xl">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
              </div>
            </div>

            {/* Stat 2: Active Folders */}
            <div className="bg-slate-950/20 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-sm backdrop-blur-md">
              <div>
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Active Folders</span>
                <span className="text-2xl font-extrabold text-slate-100 mt-1 block">{folders.length}</span>
              </div>
              <div className="p-3 bg-yellow-950/30 text-yellow-500 border border-yellow-900/20 rounded-xl">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              </div>
            </div>

            {/* Stat 3: Total Size */}
            <div className="bg-slate-950/20 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between shadow-sm backdrop-blur-md">
              <div>
                <span className="text-slate-500 text-xs font-bold uppercase tracking-wider block">Storage Used</span>
                <span className="text-2xl font-extrabold text-slate-100 mt-1 block">
                  {formatFileSize(files.reduce((acc, f) => acc + (f.file_size || 0), 0))}
                </span>
              </div>
              <div className="p-3 bg-emerald-950/30 text-emerald-450 border border-emerald-900/20 rounded-xl">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 7v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 15h6" />
                </svg>
              </div>
            </div>
          </div>

          {/* Search & Sort Panel */}
          {(files.length > 0 || folders.length > 0) && (
            <div className="flex flex-col sm:flex-row gap-3 items-center w-full">
              <div className="relative flex-1 w-full">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search files and folders..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950/40 border border-slate-800 rounded-xl py-3 pl-10 pr-10 text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-medium text-sm"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-200"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Sorting Selector */}
              {files.length > 0 && (
                <div className="relative w-full sm:w-auto flex-shrink-0">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="w-full sm:w-auto bg-slate-950/40 border border-slate-800 rounded-xl py-3 pl-4 pr-10 text-slate-350 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all font-semibold text-xs cursor-pointer appearance-none"
                  >
                    <option value="date_desc">Date: Newest First</option>
                    <option value="date_asc">Date: Oldest First</option>
                    <option value="name_asc">Name: A to Z</option>
                    <option value="name_desc">Name: Z to A</option>
                    <option value="size_desc">Size: Largest First</option>
                    <option value="size_asc">Size: Smallest First</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-slate-500">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Bulk Action Panel for selected files */}
          {selectedIds.length > 0 && (
            <div className="bg-indigo-950/20 border border-indigo-900/50 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-md">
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

          {/* Main List Content */}
          {folders.length > 0 || files.length > 0 ? (
            <div className="space-y-10">
              {/* SECTION 1: Folders Grid */}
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
                  <span>Folders</span>
                </h3>
                {foldersToDisplay.length > 0 ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {foldersToDisplay.map((folder) => (
                      <FolderCard
                        key={folder.id}
                        folder={folder}
                        onRenameSuccess={handleFolderRenameSuccess}
                        onArchive={handleArchiveFolder}
                        onAddToast={addToast}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 text-sm italic">
                    {searchQuery ? 'No folders match your search query.' : 'No folders yet.'}
                  </p>
                )}
              </section>
 
              {/* SECTION 2: Files */}
              <section className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-300 flex items-center gap-2">
                  <svg className="w-5 h-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  <span>{searchQuery ? 'Files' : 'Files — Root Level'}</span>
                </h3>
 
                {sortedFiles.length > 0 && (
                  <div className="flex items-center space-x-3 px-4 py-2 border-b border-slate-800">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={(e) => handleSelectAllToggle(e.target.checked)}
                      className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-800 h-5 w-5 cursor-pointer"
                      id="select-all"
                    />
                    <label
                      htmlFor="select-all"
                      className="text-slate-400 text-sm font-semibold cursor-pointer select-none"
                    >
                      Select All ({sortedFiles.length} file{sortedFiles.length > 1 ? 's' : ''})
                    </label>
                  </div>
                )}
 
                {sortedFiles.length > 0 ? (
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
                ) : (
                  <p className="text-slate-500 text-sm italic">
                    {searchQuery ? 'No files match your search query.' : 'No files in root.'}
                  </p>
                )}
              </section>
            </div>
          ) : (
            /* Empty State Container */
            <div className="flex flex-col items-center justify-center border border-slate-800 bg-slate-950/20 rounded-2xl p-16 text-center">
              <div className="p-4 bg-slate-800/50 text-red-500 rounded-full border border-slate-750 mb-4">
                <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                  />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 15h6M9 11h6" />
                </svg>
              </div>
              <h3 className="text-slate-200 font-semibold text-lg">No merged PDFs yet</h3>
              <p className="text-slate-500 text-sm mt-2 max-w-xs mx-auto">
                All generated PDF files and folders will be listed here for LAN-wide sharing and management.
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-900/30 transition-all cursor-pointer active:scale-95"
                >
                  <span>Go Merge Images</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>
              </div>
            </div>
          )}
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
                  className="w-full text-left p-3 rounded-xl border border-slate-700 bg-slate-900/40 hover:border-indigo-500 hover:bg-slate-900/60 transition-all cursor-pointer flex items-center space-x-3"
                >
                  <div className="p-2 bg-slate-900 rounded-lg text-slate-500 border border-slate-750 flex-shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                  </div>
                  <span className="text-slate-200 font-bold text-sm">Root Level</span>
                </button>

                {/* Folder list */}
                {folders.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => handleBulkMove(f.id)}
                    className="w-full text-left p-3 rounded-xl border border-slate-700 bg-slate-900/40 hover:border-indigo-500 hover:bg-slate-900/60 transition-all cursor-pointer flex items-center space-x-3"
                  >
                    <div className="p-2 bg-slate-900 rounded-lg text-yellow-500 border border-slate-750 flex-shrink-0">
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-slate-200 font-bold text-sm block truncate">{f.name}</span>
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
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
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
                    className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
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
