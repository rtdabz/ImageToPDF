import React from 'react';
import { UploadedImage } from '../types';
import ImageCard from './ImageCard';

interface ImageListProps {
  images: UploadedImage[];
  selectedIds: number[];
  onSelect: (ids: number | number[], checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  onReorder: (newOrder: { id: number; sort_order: number }[]) => void;
  onDelete: (id: number) => void;
  onPreviewImage: (image: UploadedImage) => void;
  onClearAll: () => void;
  onBulkDelete: () => void;
}

export default function ImageList({
  images,
  selectedIds,
  onSelect,
  onSelectAll,
  onReorder,
  onDelete,
  onPreviewImage,
  onClearAll,
  onBulkDelete,
}: ImageListProps) {
  const isAllSelected = images.length > 0 && selectedIds.length === images.length;

  const [dragOverIndex, setDragOverIndex] = React.useState<number | null>(null);
  const [lastSelectedIndex, setLastSelectedIndex] = React.useState<number | null>(null);
  const draggedIndexRef = React.useRef<number | null>(null);

  const handleDragStart = (index: number) => {
    draggedIndexRef.current = index;
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndexRef.current !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (index: number) => {
    setDragOverIndex(null);
    const draggedIndex = draggedIndexRef.current;
    if (draggedIndex === null || draggedIndex === index) return;

    const newImages = [...images];
    // Remove element from source index and insert at target index
    const [removed] = newImages.splice(draggedIndex, 1);
    newImages.splice(index, 0, removed);

    // Map to new order array
    const newOrder = newImages.map((img, i) => ({
      id: img.id,
      sort_order: i + 1,
    }));

    onReorder(newOrder);
    draggedIndexRef.current = null;
  };

  const handleMove = (index: number, direction: 'up' | 'down') => {
    const newImages = [...images];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;

    if (targetIndex < 0 || targetIndex >= newImages.length) return;

    // Swap items
    const temp = newImages[index];
    newImages[index] = newImages[targetIndex];
    newImages[targetIndex] = temp;

    // Generate new ordering array
    const newOrder = newImages.map((img, i) => ({
      id: img.id,
      sort_order: i + 1,
    }));

    onReorder(newOrder);
  };

  const handleSelectChange = (id: number, checked: boolean, shiftKey: boolean) => {
    const currentIndex = images.findIndex((img) => img.id === id);

    if (shiftKey && lastSelectedIndex !== null && currentIndex !== -1) {
      const start = Math.min(lastSelectedIndex, currentIndex);
      const end = Math.max(lastSelectedIndex, currentIndex);
      const rangeIds = images.slice(start, end + 1).map((img) => img.id);
      onSelect(rangeIds, checked);
    } else {
      onSelect(id, checked);
    }

    if (currentIndex !== -1) {
      setLastSelectedIndex(currentIndex);
    }
  };

  return (
    <div className="space-y-4">
      {/* List Header Actions */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-4">
          <label className="flex items-center space-x-2 text-sm text-slate-400 hover:text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={(e) => onSelectAll(e.target.checked)}
              className="w-4 h-4 text-indigo-600 bg-slate-900 border-slate-700 rounded focus:ring-indigo-500 focus:ring-offset-slate-900 focus:ring-2 cursor-pointer transition-colors"
            />
            <span>Select All ({selectedIds.length} / {images.length})</span>
          </label>
          <button
            onClick={onClearAll}
            className="text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors flex items-center gap-1 cursor-pointer bg-slate-800 hover:bg-slate-750 px-2.5 py-1 rounded-md border border-slate-700 hover:border-slate-650"
            title="Clear Workspace"
          >
            <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            <span>Clear Workspace</span>
          </button>
          {selectedIds.length > 0 && (
            <button
              onClick={onBulkDelete}
              className="text-xs font-semibold text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 cursor-pointer bg-rose-950/20 hover:bg-rose-950/40 px-2.5 py-1 rounded-md border border-rose-900/30 hover:border-rose-800/50"
              title="Delete Selected Images"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              <span>Delete Selected ({selectedIds.length})</span>
            </button>
          )}
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Tip: Drag and drop cards or use arrows to reorder
        </span>
      </div>

      {/* Grid List */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((image, index) => (
          <div
            key={image.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDragLeave={handleDragLeave}
            onDrop={() => handleDrop(index)}
            className={`transition-all duration-200 cursor-move rounded-xl ${
              dragOverIndex === index
                ? 'ring-2 ring-indigo-500 scale-105 shadow-lg shadow-indigo-900/30'
                : ''
            }`}
          >
            <ImageCard
              image={image}
              isSelected={selectedIds.includes(image.id)}
              onSelectChange={handleSelectChange}
              onMoveUp={() => handleMove(index, 'up')}
              onMoveDown={() => handleMove(index, 'down')}
              onDelete={() => onDelete(image.id)}
              onPreview={() => onPreviewImage(image)}
              isFirst={index === 0}
              isLast={index === images.length - 1}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

