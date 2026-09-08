export default function TypingIndicator() {
  return <div aria-label="Đang nhập" className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm"><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:0ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:150ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:300ms]" /></div>;
}
