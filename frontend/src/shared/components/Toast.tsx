'use client';

import { useEffect } from 'react';

export default function Toast({ open, message, tone = 'success', duration = 2500, onClose }: { open: boolean; message: string; tone?: 'success' | 'info' | 'danger'; duration?: number; onClose: () => void }) {
  useEffect(() => { if (!open) return; const timer = window.setTimeout(onClose, duration); return () => window.clearTimeout(timer); }, [open, duration, onClose]);
  if (!open) return null;
  const tones = { success: 'bg-emerald-600', info: 'bg-slate-900', danger: 'bg-red-600' };
  return <div role="status" className={`fixed bottom-6 left-1/2 z-[300] -translate-x-1/2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${tones[tone]}`}>{message}</div>;
}
