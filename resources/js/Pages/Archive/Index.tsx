import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { MergedFile, Folder, ToastMessage } from '../../types';
import Toast from '../../Components/Toast';
import { formatFileSize } from '../../utils/formatFileSize';

interface ArchiveIndexProps {
  folders: Folder[];
  files: MergedFile[];
  flash: {
    success?: string;
    error?: string;
  };
}

export default function ArchiveIndex({ folders, files, flash }: ArchiveIndexProps) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (type: 'success' | 'error', message: React.ReactNode) => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, type, message }]);
  };

  const closeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    if (flash?.success) {
      addToast('success', flash.success);
    }
    if (flash?.error) {
      addToast('error', flash.error);
    }
  }, [flash]);

  const handleRestoreFolder = (id: number) => {
    router.put(
      `/folders/${id}/restore`,
      {},
      {
        onSuccess: () => {
          // Automatic page reload updates lists
        },
        onError: () => {
          addToast('error', 'Failed to restore the folder.');
        },
      }
    );
  };

  const handleRestoreFile = (id: number) => {
    router.put(
      `/storage-library/${id}/restore`,
      {},
      {
        onSuccess: () => {
          // Automatic page reload updates lists
        },
        onError: () => {
          addToast('error', 'Failed to restore the file.');
        },
      }
    );
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }) + ' ' + d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const hasItems = folders.length > 0 || files.length > 0;

  return (
    <>
      <Head title="Archive - Storage Library" />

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
                  className="text-sm font-semibold transition-colors duration-200 py-1 text-slate-400 hover:text-slate-200"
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
          {/* Back to Library */}
          <Link
            href="/storage-library"
            className="inline-flex items-center space-x-2 text-sm text-slate-400 hover:text-slate-200 font-semibold group cursor-pointer transition-colors"
          >
            <svg
              className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Back to Storage Library</span>
          </Link>

          {/* Top Section */}
          <div className="border-b border-slate-800 pb-4">
            <h2 className="text-2xl font-bold text-slate-100">Archive</h2>
            <p className="text-slate-400 text-sm mt-1">
              Archived folders and files are stored here. Restore them anytime.
            </p>
          </div>

          {hasItems ? (
            <div className="space-y-10">
              {/* SECTION 1: Archived Folders */}
              {folders.length > 0 && (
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
                    <span>Archived Folders</span>
                  </h3>

                  <div className="bg-slate-800/40 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="divide-y divide-slate-800">
                      {folders.map((folder) => (
                        <div
                          key={folder.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/20 transition-colors"
                        >
                          <div className="flex items-center space-x-3 min-w-0">
                            <svg
                              className="w-6 h-6 text-yellow-500 flex-shrink-0"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
                              />
                            </svg>
                            <div className="truncate">
                              <span className="text-slate-200 font-semibold text-sm truncate block" title={folder.name}>
                                {folder.name}
                              </span>
                              <span className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 font-medium">
                                <span>{folder.files_count || 0} file(s) inside</span>
                                <span>·</span>
                                <span>Archived on {formatDate(folder.archived_at)}</span>
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={() => handleRestoreFolder(folder.id)}
                            className="px-3.5 py-1.5 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-900/30 hover:border-emerald-500/50 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2.5}
                                d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 12H21"
                              />
                            </svg>
                            <span>Restore</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* SECTION 2: Archived Files */}
              {files.length > 0 && (
                <section className="space-y-4">
                  <h3 className="text-lg font-semibold text-slate-300 flex items-center gap-2">
                    <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                      />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 15h6M9 11h6" />
                    </svg>
                    <span>Archived Files</span>
                  </h3>

                  <div className="bg-slate-800/40 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="divide-y divide-slate-800">
                      {files.map((file) => (
                        <div
                          key={file.id}
                          className="p-4 flex items-center justify-between gap-4 hover:bg-slate-800/20 transition-colors"
                        >
                          <div className="flex items-center space-x-3 min-w-0 flex-1">
                            <div className="p-1.5 bg-slate-900/50 rounded-lg text-red-500 border border-slate-800 flex-shrink-0">
                              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={1.5}
                                  d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                                />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 15h6M9 11h6" />
                              </svg>
                            </div>
                            <div className="truncate min-w-0">
                              <span
                                className="text-slate-200 font-semibold text-sm truncate block"
                                title={file.display_name}
                              >
                                {file.display_name}
                              </span>
                              <span className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                                <span className="truncate" title={file.filename}>
                                  {file.filename}
                                </span>
                                <span>·</span>
                                <span>{formatFileSize(file.file_size)}</span>
                                <span>·</span>
                                <span>Archived on {formatDate(file.archived_at)}</span>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center space-x-2 flex-shrink-0">
                            {/* View Button */}
                            <button
                              onClick={() => window.open(file.url, '_blank')}
                              className="p-1.5 bg-slate-900 border border-slate-700 hover:border-sky-900/50 hover:bg-sky-950/20 text-slate-400 hover:text-sky-400 rounded-lg transition-all cursor-pointer"
                              title="View PDF"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>

                            {/* Restore Button */}
                            <button
                              onClick={() => handleRestoreFile(file.id)}
                              className="px-3.5 py-1.5 bg-emerald-950/40 border border-emerald-500/30 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-900/30 hover:border-emerald-500/50 rounded-lg text-xs font-semibold transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2.5}
                                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 1121.21 12H21"
                                />
                              </svg>
                              <span>Restore</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          ) : (
            /* Empty State Container */
            <div className="flex flex-col items-center justify-center border border-slate-800 bg-slate-950/20 rounded-2xl p-16 text-center">
              <div className="p-4 bg-slate-800/50 text-slate-500 rounded-full border border-slate-750 mb-4 animate-pulse">
                <svg className="w-12 h-12 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                  />
                </svg>
              </div>
              <h3 className="text-slate-200 font-semibold text-lg">Archive is empty</h3>
              <p className="text-slate-500 text-sm mt-2 max-w-xs mx-auto">
                Any archived folders and PDF files will appear here, and can be restored back to the Storage Library at any time.
              </p>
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
      </div>
    </>
  );
}
