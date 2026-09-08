'use client';

import { useEffect, useRef, useState } from 'react';

export default function CountdownTimer({ seconds, running, onTimeout }: { seconds: number; running: boolean; onTimeout?: () => void }) {
  const [remaining, setRemaining] = useState(seconds);
  const deadline = useRef(0);
  const fired = useRef(false);
  useEffect(() => { setRemaining(seconds); deadline.current = 0; fired.current = false; }, [seconds]);
  useEffect(() => { if (!running) return; if (!deadline.current) deadline.current = Date.now() + remaining * 1000; const timer = window.setInterval(() => { const next = Math.max(0, (deadline.current - Date.now()) / 1000); setRemaining(next); if (!next) { if (!fired.current) { fired.current = true; onTimeout?.(); } window.clearInterval(timer); } }, 100); return () => window.clearInterval(timer); }, [running, onTimeout]);
  const percent = seconds > 0 ? remaining / seconds * 100 : 0;
  return <div className="relative h-20 w-20"><svg viewBox="0 0 72 72" className="h-20 w-20 -rotate-90 text-primary-600"><circle cx="36" cy="36" r="30" fill="none" stroke="#e2e8f0" strokeWidth="5" /><circle cx="36" cy="36" r="30" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray={2 * Math.PI * 30} strokeDashoffset={2 * Math.PI * 30 * (1 - percent / 100)} /></svg><span className="absolute inset-0 flex items-center justify-center font-mono text-xl font-bold">{Math.ceil(remaining)}</span></div>;
}
