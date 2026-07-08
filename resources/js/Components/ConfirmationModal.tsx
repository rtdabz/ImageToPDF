import React, { useEffect } from 'react';

interface ConfirmationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onCancel: () => void;
}

export default function ConfirmationModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'warning',
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      } else if (e.key === 'Enter') {
        onConfirm();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onConfirm, onCancel]);

  if (!isOpen) return null;

  const isDanger = type === 'danger';
  const isWarning = type === 'warning';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm transition-all duration-300">
      {/* Backdrop Click Close */}
      <div className="absolute inset-0 cursor-pointer" onClick={onCancel} />

      {/* Modal Card */}
      <div className="relative z-10 bg-slate-800 border border-slate-700/80 rounded-2xl p-6 max-w-sm w-full mx-4 shadow-2xl shadow-slate-950/60 transform transition-all duration-300 animate-slide-in scale-100 flex flex-col items-center text-center">
        {/* Visual Icon Badge */}
        <div className={`p-4 rounded-full mb-4 border ${
          isDanger
            ? 'bg-rose-950/50 border-rose-500/30 text-rose-400 shadow-lg shadow-rose-950/20'
            : isWarning
              ? 'bg-amber-950/50 border-amber-500/30 text-amber-400 shadow-lg shadow-amber-950/20'
              : 'bg-indigo-950/50 border-indigo-500/30 text-indigo-400 shadow-lg shadow-indigo-950/20'
        }`}>
          {isDanger || isWarning ? (
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          ) : (
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )}
        </div>

        {/* Text Area */}
        <h3 className="text-lg font-bold text-slate-100 mb-2 tracking-tight">{title}</h3>
        <p className="text-slate-300 text-sm leading-relaxed mb-6 max-w-xs">{message}</p>

        {/* Buttons Action Grid */}
        <div className="flex items-center justify-center gap-3 w-full">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 bg-slate-700/50 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-sm font-semibold transition-all duration-200 cursor-pointer text-center"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-4 py-2.5 rounded-xl text-white text-sm font-semibold shadow-md transition-all duration-200 cursor-pointer text-center ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-900/20 active:scale-95'
                : isWarning
                  ? 'bg-amber-600 hover:bg-amber-500 shadow-amber-900/20 active:scale-95'
                  : 'bg-indigo-600 hover:bg-indigo-500 shadow-indigo-900/20 active:scale-95'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
