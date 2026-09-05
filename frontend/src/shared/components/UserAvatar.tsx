'use client';

import React, { useState } from 'react';
import Image from 'next/image';

const COLORS = [
  '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B',
  '#10B981', '#EF4444', '#6366F1', '#14B8A6',
];

function colorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

interface UserAvatarProps {
  src?:       string | null;
  name:       string;
  size?:      number;
  className?: string;
  online?:    boolean;
}

export default function UserAvatar({ src, name, size = 40, className = '', online }: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = !!src && !imgFailed;
  const bg        = colorFor(name || '?');
  const text      = initials(name || '?');
  const fontSize  = Math.round(size * 0.38);

  return (
    <div
      className={`relative flex-shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      {showImage ? (
        <Image
          src={src!}
          alt={name}
          fill
          sizes={`${size}px`}
          className="rounded-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center select-none"
          style={{ backgroundColor: bg, fontSize, color: '#fff', fontWeight: 600, lineHeight: 1 }}
          aria-label={name}
        >
          {text}
        </div>
      )}

      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white ${online ? 'bg-emerald-500' : 'bg-slate-300'}`}
          style={{ width: Math.round(size * 0.28), height: Math.round(size * 0.28) }}
        />
      )}
    </div>
  );
}
