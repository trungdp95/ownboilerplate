interface BackButtonProps {
  onClick?: () => void;
  className?: string;
  /** 'light' (default) for white/light backgrounds, 'dark' for dark-themed screens. */
  variant?: 'light' | 'dark';
}

const VARIANT_CLASSES: Record<'light' | 'dark', string> = {
  light: 'text-slate-600 hover:bg-slate-100',
  dark: 'text-white/70 hover:text-white hover:bg-white/10',
};

export default function BackButton({ onClick, className = '', variant = 'light' }: BackButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
    </button>
  );
}
