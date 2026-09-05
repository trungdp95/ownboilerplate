'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export default function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);

  useEffect(() => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sheet.style.transform = open ? 'translateY(0)' : 'translateY(100%)';
    }));
  }, [open]);

  function close() {
    const sheet = sheetRef.current;
    if (!sheet) { onClose(); return; }
    sheet.style.transition = 'transform 0.25s cubic-bezier(.4,0,.6,1)';
    sheet.style.transform = 'translateY(100%)';
    sheet.addEventListener('transitionend', onClose, { once: true });
  }

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex flex-col justify-end">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40"
        onClick={close}
      />

      {/* Sheet */}
      <div
        ref={sheetRef}
        className="relative bg-white rounded-t-2xl w-full max-w-lg mx-auto"
        style={{ transform: 'translateY(100%)', transition: 'transform 0.3s cubic-bezier(.25,.46,.45,.94)' }}
        onTouchStart={(e) => { touchStartY.current = e.touches[0].clientY; }}
        onTouchEnd={(e) => { if (e.changedTouches[0].clientY - touchStartY.current > 60) close(); }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-200" />
        </div>

        {title && (
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <h3 className="text-base font-semibold ">{title}</h3>
            <button
              onClick={close}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-slate-400"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className="pb-safe">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
