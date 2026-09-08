'use client';

import { useRef } from 'react';

export default function OtpInput({ value, onChange, length = 6, error }: { value: string; onChange: (value: string) => void; length?: number; error?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, index) => value[index] ?? '');
  function setDigit(index: number, input: string) {
    const digit = input.replace(/\D/g, '').slice(-1);
    const next = [...digits]; next[index] = digit; onChange(next.join('').slice(0, length));
    if (digit) refs.current[Math.min(index + 1, length - 1)]?.focus();
  }
  function paste(text: string) {
    const next = text.replace(/\D/g, '').slice(0, length); onChange(next);
    refs.current[Math.min(next.length, length - 1)]?.focus();
  }
  return <div className="flex gap-2">{digits.map((digit, index) => <input key={index} ref={(node) => { refs.current[index] = node; }} value={digit} inputMode="numeric" aria-label={`Digit ${index + 1}`} onChange={(event) => setDigit(index, event.target.value)} onKeyDown={(event) => { if (event.key === 'Backspace' && !digit && index) refs.current[index - 1]?.focus(); }} onPaste={index === 0 ? (event) => { event.preventDefault(); paste(event.clipboardData.getData('text')); } : undefined} className={`h-11 min-w-0 flex-1 rounded-xl border text-center text-lg font-bold outline-none focus:border-primary-500 ${error ? 'border-red-400' : 'border-slate-200'}`} />)}</div>;
}
