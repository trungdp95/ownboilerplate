import { useState } from 'react';

export function useImageNavigation(totalImages: number, initialIndex: number = 0) {
  const [currentIndex, setCurrentIndex] = useState(Math.max(0, Math.min(initialIndex, totalImages - 1)));

  const next = () => {
    setCurrentIndex((prev) => (prev + 1) % totalImages);
  };

  const prev = () => {
    setCurrentIndex((prev) => (prev - 1 + totalImages) % totalImages);
  };

  const goTo = (index: number) => {
    const normalized = Math.max(0, Math.min(index, totalImages - 1));
    setCurrentIndex(normalized);
  };

  return {
    currentIndex,
    next,
    prev,
    goTo,
    setCurrentIndex,
  };
}
