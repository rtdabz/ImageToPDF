import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import axios from 'axios';
import { UploadedImage, ToastMessage, Folder } from '../../types';
import UploadZone from '../../Components/UploadZone';
import MergePanel from '../../Components/MergePanel';
import ImageList from '../../Components/ImageList';
import Toast from '../../Components/Toast';
import ConfirmationModal from '../../Components/ConfirmationModal';

interface IndexProps {
  images: UploadedImage[];
  folders: Folder[];
  flash: {
    success?: string;
    error?: string;
  };
}

export default function Index({ images, folders, flash }: IndexProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [previewImage, setPreviewImage] = useState<UploadedImage | null>(null);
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
    if (flash?.success) {
      addToast('success', flash.success);
    }
    if (flash?.error) {
      addToast('error', flash.error);
    }
  }, [flash]);

  useEffect(() => {
    const validIds = images.map((img) => img.id);
    setSelectedIds((prev) => prev.filter((id) => validIds.includes(id)));
  }, [images]);

  const handleClearWorkspace = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clear Workspace',
      message: 'Are you sure you want to delete all images from the workspace? This action is permanent and cannot be undone.',
      confirmText: 'Clear All',
      cancelText: 'Keep Images',
      type: 'danger',
      onConfirm: () => {
        router.delete('/images', {
          onSuccess: () => {
            setSelectedIds([]);
            setPreviewImage(null);
          },
          onError: () => {
            addToast('error', 'Failed to clear the workspace.');
          },
        });
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  useEffect(() => {
    if (!previewImage) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewImage(null);
      } else if (e.key === 'ArrowRight') {
        const currentIndex = images.findIndex((img) => img.id === previewImage.id);
        if (currentIndex !== -1) {
          const nextIndex = (currentIndex + 1) % images.length;
          setPreviewImage(images[nextIndex]);
        }
      } else if (e.key === 'ArrowLeft') {
        const currentIndex = images.findIndex((img) => img.id === previewImage.id);
        if (currentIndex !== -1) {
          const prevIndex = (currentIndex - 1 + images.length) % images.length;
          setPreviewImage(images[prevIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewImage, images]);

  const handleSelect = (ids: number | number[], checked: boolean) => {
    const idArray = Array.isArray(ids) ? ids : [ids];
    setSelectedIds((prev) => {
      if (checked) {
        const next = [...prev];
        idArray.forEach((id) => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      } else {
        return prev.filter((item) => !idArray.includes(item));
      }
    });
  };

  const handleSelectAll = (checked: boolean) => {
    setSelectedIds(checked ? images.map((img) => img.id) : []);
  };

  const handleDelete = (id: number) => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Image',
      message: 'Are you sure you want to delete this image? This action will permanently remove the file from local storage.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      type: 'danger',
      onConfirm: () => {
        router.delete(`/images/${id}`, {
          onSuccess: () => {
            setSelectedIds((prev) => prev.filter((itemId) => itemId !== id));
            if (previewImage?.id === id) {
              setPreviewImage(null);
            }
          },
          onError: () => {
            addToast('error', 'Failed to delete the image.');
          },
        });
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleBulkDeleteImages = () => {
    if (selectedIds.length === 0) return;

    setConfirmModal({
      isOpen: true,
      title: 'Delete Selected Images',
      message: `Are you sure you want to permanently delete the ${selectedIds.length} selected images from the workspace?`,
      confirmText: 'Delete Selected',
      cancelText: 'Cancel',
      type: 'danger',
      onConfirm: () => {
        router.post(
          '/images/bulk-delete',
          { ids: selectedIds },
          {
            onSuccess: () => {
              setSelectedIds([]);
            },
            onError: () => {
              addToast('error', 'Failed to delete selected images.');
            },
          }
        );
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
      },
    });
  };

  const handleReorder = async (newOrder: { id: number; sort_order: number }[]) => {
    try {
      await axios.put('/images/reorder', { orders: newOrder });
      addToast('success', 'Images reordered successfully.');
      router.reload({ only: ['images'] });
    } catch (error) {
      addToast('error', 'Failed to update image order.');
    }
  };

  return (
    <>
      <Head title="Merge Images to PDF" />

      <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
        {/* Sticky Header Navbar */}
        <header className="sticky top-0 z-30 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center space-x-3 group cursor-pointer">
              <div className="p-2.5 bg-indigo-600 group-hover:bg-indigo-500 rounded-xl text-white shadow-md shadow-indigo-900/30 transition-colors">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white group-hover:text-indigo-300 transition-colors">SnapPDF</h1>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">LAN-ready · No internet needed</p>
              </div>
            </Link>
            <div className="flex items-center space-x-6">
              <nav className="flex space-x-4">
                <Link
                  href="/"
                  className="text-sm font-semibold transition-colors duration-200 py-1 text-indigo-400 border-b-2 border-indigo-500"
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

        {/* Main Workspace Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 space-y-8">
          {/* Upload Section */}
          <section className="space-y-2">
            <h2 className="text-lg font-semibold text-slate-200">Upload Files</h2>
            <UploadZone onAddToast={addToast} />
          </section>

          {/* Image Workspace */}
          {images.length > 0 ? (
            <div className="space-y-6">
              {/* Merge Actions panel */}
              <section>
                <MergePanel selectedIds={selectedIds} folders={folders} onAddToast={addToast} />
              </section>

              {/* Uploaded Gallery List */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold text-slate-200">Workspace Gallery</h2>
                <ImageList
                  images={images}
                  selectedIds={selectedIds}
                  onSelect={handleSelect}
                  onSelectAll={handleSelectAll}
                  onReorder={handleReorder}
                  onDelete={handleDelete}
                  onPreviewImage={(image) => setPreviewImage(image)}
                  onClearAll={handleClearWorkspace}
                  onBulkDelete={handleBulkDeleteImages}
                />
              </section>
            </div>
          ) : (
            /* Empty State Container */
            <div className="flex flex-col items-center justify-center border border-slate-800 bg-slate-950/20 rounded-2xl p-16 text-center">
              <div className="p-4 bg-slate-800/50 text-slate-600 rounded-full border border-slate-800 mb-4">
                <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-slate-200 font-semibold text-base">No images uploaded yet</h3>
              <p className="text-slate-500 text-sm mt-1 max-w-xs mx-auto">
                Drag and drop your files or browse to upload images onto the local server workspace.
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

        {/* Lightbox Preview Modal */}
        {previewImage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md transition-all duration-300">
            {/* Close Overlay Click */}
            <div className="absolute inset-0 cursor-zoom-out" onClick={() => setPreviewImage(null)} />

            {/* Close Button */}
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 z-50 p-2.5 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-700/50 backdrop-blur-sm transition-all shadow-lg cursor-pointer"
              title="Close Preview (Esc)"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Left Nav Button */}
            <button
              onClick={() => {
                const currentIndex = images.findIndex((img) => img.id === previewImage.id);
                if (currentIndex !== -1) {
                  const prevIndex = (currentIndex - 1 + images.length) % images.length;
                  setPreviewImage(images[prevIndex]);
                }
              }}
              className="absolute left-4 z-50 p-3 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-700/50 backdrop-blur-sm transition-all shadow-lg cursor-pointer"
              title="Previous Image (Left Arrow)"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* Content Container */}
            <div className="relative z-10 max-w-[90vw] max-h-[85vh] flex flex-col items-center select-none pointer-events-none">
              <img
                src={previewImage.url}
                alt={previewImage.original_name}
                className="max-w-full max-h-[75vh] object-contain rounded-lg shadow-2xl pointer-events-auto border border-slate-800"
              />

              {/* Bottom Image Info Badge */}
              <div className="mt-4 px-4 py-2 bg-slate-900/80 hover:bg-slate-900 border border-slate-700/50 backdrop-blur-sm text-slate-200 text-sm font-medium rounded-full shadow-lg pointer-events-auto flex items-center gap-2 max-w-lg truncate">
                <span className="text-indigo-400 font-mono text-xs font-semibold">#{images.findIndex((img) => img.id === previewImage.id) + 1}</span>
                <span className="truncate" title={previewImage.original_name}>{previewImage.original_name}</span>
              </div>
            </div>

            {/* Right Nav Button */}
            <button
              onClick={() => {
                const currentIndex = images.findIndex((img) => img.id === previewImage.id);
                if (currentIndex !== -1) {
                  const nextIndex = (currentIndex + 1) % images.length;
                  setPreviewImage(images[nextIndex]);
                }
              }}
              className="absolute right-4 z-50 p-3 bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white rounded-full border border-slate-700/50 backdrop-blur-sm transition-all shadow-lg cursor-pointer"
              title="Next Image (Right Arrow)"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}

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
      </div>
    </>
  );
}

