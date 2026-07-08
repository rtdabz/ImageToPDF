import React from 'react';
import { UploadedImage } from '../types';

interface ImageCardProps {
  image: UploadedImage;
  isSelected: boolean;
  onSelectChange: (id: number, checked: boolean, shiftKey: boolean) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
  onPreview: () => void;
  isFirst: boolean;
  isLast: boolean;
}

export default function ImageCard({
  image,
  isSelected,
  onSelectChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  onPreview,
  isFirst,
  isLast,
}: ImageCardProps) {
  return (
    <div
      className={`group relative bg-slate-800 border rounded-xl overflow-hidden shadow-md hover:shadow-lg transition-all duration-300 flex flex-col ${
        isSelected
          ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-slate-800/90 shadow-indigo-950/20 scale-[0.99]'
          : 'border-slate-700 hover:border-slate-600'
      }`}
    >
      {/* Thumbnail Section */}
      <div
        onClick={onPreview}
        className="relative aspect-square w-full overflow-hidden bg-slate-900 cursor-zoom-in"
      >
        <img
          src={image.url}
          alt={image.original_name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          loading="lazy"
        />

        {/* Hover magnifier lens overlay */}
        <div className="absolute inset-0 bg-slate-950/0 hover:bg-slate-950/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-all duration-200">
          <div className="p-2.5 bg-slate-900/80 backdrop-blur-sm rounded-full border border-slate-700 text-slate-300 scale-90 hover:scale-100 hover:text-white transition-all">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
            </svg>
          </div>
        </div>
        
        {/* Selection Checkbox */}
        <div className="absolute top-2 left-2 z-10" onClick={(e) => e.stopPropagation()}>
          <input
            type="checkbox"
            checked={isSelected}
            onChange={(e) => {
              const nativeEvent = e.nativeEvent as any;
              const shiftKey = nativeEvent.shiftKey || false;
              onSelectChange(image.id, e.target.checked, shiftKey);
            }}
            className="w-5 h-5 text-indigo-600 bg-slate-900 border-slate-700 rounded focus:ring-indigo-500 focus:ring-offset-slate-900 focus:ring-2 cursor-pointer transition-colors"
          />
        </div>

        {/* Index Badge */}
        <div className="absolute top-2 right-2 bg-slate-900/80 backdrop-blur-sm text-slate-300 text-xs px-2 py-0.5 rounded-md font-mono border border-slate-700/50">
          #{image.sort_order}
        </div>
      </div>

      {/* Info & Action Bar */}
      <div className="p-3 flex-1 flex flex-col justify-between">
        <p
          className="text-sm font-medium text-slate-200 truncate mb-3"
          title={image.original_name}
        >
          {image.original_name}
        </p>

        {/* Controls */}
        <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-700/50">
          {/* Reordering */}
          <div className="flex items-center space-x-1">
            <button
              onClick={onMoveUp}
              disabled={isFirst}
              className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors ${
                isFirst ? 'opacity-30 cursor-not-allowed' : ''
              }`}
              title="Move Up"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <button
              onClick={onMoveDown}
              disabled={isLast}
              className={`p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-700 transition-colors ${
                isLast ? 'opacity-30 cursor-not-allowed' : ''
              }`}
              title="Move Down"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Delete Action */}
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg text-rose-400 hover:text-rose-200 hover:bg-rose-950/30 transition-colors"
            title="Delete Image"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}

