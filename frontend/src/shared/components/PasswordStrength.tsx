export default function PasswordStrength({ value }: { value: string }) {
  if (!value) return null;
  const score = [value.length >= 8, value.length >= 12, /[A-Z]|[0-9]/.test(value), /[^A-Za-z0-9]/.test(value)].filter(Boolean).length;
  const labels = ['Yếu', 'Trung bình', 'Khá', 'Mạnh'];
  const colors = ['bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-emerald-500'];
  return <div><div className="flex gap-1">{labels.map((_, index) => <span key={index} className={`h-1 flex-1 rounded-full ${index < score ? colors[Math.max(0, score - 1)] : 'bg-slate-200'}`} />)}</div><p className="mt-1 text-xs text-slate-500">Độ mạnh: {labels[Math.max(0, score - 1)]}</p></div>;
}
