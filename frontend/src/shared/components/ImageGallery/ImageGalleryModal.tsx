'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface Image {
  image_url: string;
  caption?: string | null;
  image_type?: string | null;
}

interface ImageGalleryModalProps {
  images: Image[];
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  isOpen: boolean;
}

export function ImageGalleryModal({
  images,
  currentIndex,
  onIndexChange,
  onClose,
  isOpen,
}: ImageGalleryModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onIndexChange((currentIndex - 1 + images.length) % images.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onIndexChange((currentIndex + 1) % images.length);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeydown);
    return () => window.removeEventListener('keydown', handleKeydown);
  }, [isOpen, currentIndex, images.length, onIndexChange, onClose]);

  if (!isOpen || images.length === 0) return null;

  const currentImage = images[currentIndex];

  const content = (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 p-2 text-white hover:bg-white/10 rounded-lg transition"
        aria-label="Close gallery"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Main Image */}
      <div className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="relative max-w-full max-h-full">
          <img
            src={currentImage.image_url}
            alt={currentImage.caption || `Image ${currentIndex + 1}`}
            className="max-w-full max-h-[calc(100vh-200px)] object-contain rounded-lg"
          />
        </div>
      </div>

      {/* Bottom Info Bar */}
      <div className="w-full px-4 py-4 flex items-center justify-between bg-black/50 backdrop-blur-sm">
        <div className="flex-1">
          {currentImage.caption && (
            <p className="text-white text-sm font-medium">{currentImage.caption}</p>
          )}
          {currentImage.image_type && (
            <p className="text-gray-400 text-xs mt-1">{currentImage.image_type}</p>
          )}
        </div>
        <div className="text-white text-sm font-medium ml-4">
          {currentIndex + 1} / {images.length}
        </div>
      </div>

      {/* Navigation Arrows */}
      {images.length > 1 && (
        <>
          <button
            onClick={() => onIndexChange((currentIndex - 1 + images.length) % images.length)}
            className="absolute left-4 top-1/2 transform -translate-y-1/2 p-3 text-white hover:bg-white/20 rounded-lg transition z-10"
            aria-label="Previous image"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <button
            onClick={() => onIndexChange((currentIndex + 1) % images.length)}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 p-3 text-white hover:bg-white/20 rounded-lg transition z-10"
            aria-label="Next image"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}
    </div>
  );

  return createPortal(content, document.body);
}
