'use client';

import Image from 'next/image';
import Link from 'next/link';

interface HoverExpandCardProps {
  href: string;
  imageSrc: string;
  imageAlt: string;
  sizes?: string;
  minHeight?: string;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export default function HoverExpandCard({
  href, imageSrc, imageAlt, sizes = '50vw', minHeight = '290px',
  badges, actions, children,
}: HoverExpandCardProps) {
  return (
    <Link
      href={href}
      className="group relative block bg-white rounded-2xl overflow-hidden border border-slate-100 shadow-sm hover:shadow-lg transition-shadow"
    >
      {/* Image covers full card from behind */}
      <div className="absolute inset-0">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          className="object-cover transition-all duration-700 group-hover:scale-110"
          sizes={sizes}
        />
      </div>

      {/* Dark overlay on hover */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

      {/* Badges */}
      {badges && (
        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5">
          {badges}
        </div>
      )}

      {/* Actions */}
      {actions && (
        <div className="absolute top-3 right-3 z-10 flex flex-wrap gap-1.5">
          {actions}
        </div>
      )}

      {/* Content at bottom */}
      <div className="relative flex flex-col justify-end" style={{ minHeight }}>
        <div className="p-4 rounded-b-2xl bg-white transition-all duration-500 group-hover:bg-transparent">
          {children}
        </div>
      </div>
    </Link>
  );
}
