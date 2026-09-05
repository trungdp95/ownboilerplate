'use client';

import React from 'react';
import BottomSheet from '@/shared/components/BottomSheet';

interface InfoDialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  icon?: 'success' | 'info' | 'warning';
  closeLabel?: string;
}

const ICONS = {
  success: (
    <svg className="w-8 h-8 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
    </svg>
  ),
  info: (
    <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  warning: (
    <svg className="w-8 h-8 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
};

const BG_COLORS = {
  success: 'bg-emerald-100',
  info: 'bg-primary-100',
  warning: 'bg-amber-100',
};

export default function InfoDialog({ open, onClose, title, message, icon = 'success', closeLabel = 'Đóng' }: InfoDialogProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title || 'Thông báo'}>
      <div className="px-5 py-8 pb-8 flex flex-col items-center text-center gap-4">
        <div className={`w-16 h-16 rounded-full ${BG_COLORS[icon]} flex items-center justify-center`}>
          {ICONS[icon]}
        </div>
        <div>
          <p className="text-base font-bold ">{message}</p>
        </div>
        <button
          onClick={onClose}
          className="mt-2 w-full py-3 rounded-xl bg-primary-600 text-white text-sm font-semibold active:bg-primary-700 transition-colors"
        >
          {closeLabel}
        </button>
      </div>
    </BottomSheet>
  );
}
