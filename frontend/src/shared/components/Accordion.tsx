'use client';

import { useState } from 'react';

export type AccordionItem = { id: string; title: string; content: React.ReactNode };
export default function Accordion({ items, allowMultiple = false }: { items: AccordionItem[]; allowMultiple?: boolean }) {
  const [open, setOpen] = useState<string[]>([]);
  function toggle(id: string) { setOpen((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : allowMultiple ? [...ids, id] : [id]); }
  return <div className="space-y-2">{items.map((item) => { const active = open.includes(item.id); return <div key={item.id} className="overflow-hidden rounded-xl border border-slate-200"><button type="button" aria-expanded={active} onClick={() => toggle(item.id)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold"><span>{item.title}</span><span className={`text-lg transition-transform ${active ? 'rotate-45' : ''}`}>＋</span></button><div className={`grid transition-all ${active ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}><div className="overflow-hidden"><div className="border-t border-slate-100 px-4 py-3 text-sm text-slate-600">{item.content}</div></div></div></div>; })}</div>;
}
