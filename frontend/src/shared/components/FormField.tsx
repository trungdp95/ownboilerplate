import type { InputHTMLAttributes, ReactNode } from 'react';

export interface FormFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: string;
  error?: string;
  hint?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  prefixText?: string;
}

export default function FormField({ label, error, hint, leading, trailing, prefixText, required, className = '', ...props }: FormFieldProps) {
  return <label className="block text-sm font-semibold text-slate-700">
    <span>{label}{required && <span className="ml-0.5 text-red-500">*</span>}</span>
    <span className={`mt-1.5 flex h-11 items-center gap-2 rounded-xl border px-3 focus-within:border-primary-500 ${error ? 'border-red-400' : 'border-slate-200'}`}>
      {leading}{prefixText && <span className="text-slate-400">{prefixText}</span>}
      <input required={required} className={`min-w-0 flex-1 bg-transparent font-normal outline-none ${className}`} {...props} />
      {trailing}
    </span>
    {(error || hint) && <span className={`mt-1 block text-xs ${error ? 'text-red-500' : 'text-slate-400'}`}>{error || hint}</span>}
  </label>;
}
