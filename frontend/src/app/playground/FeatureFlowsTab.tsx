'use client';

import Link from 'next/link';
import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import LanguageSwitcher from '@/core/i18n/components/LanguageSwitcher';
import { useI18n } from '@/core/i18n/I18nProvider';
import NotificationsDemo from '@/features/notifications/components/NotificationsDemo';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import UserAvatar from '@/shared/components/UserAvatar';

function DemoNote({ children }: { children: React.ReactNode }) {
  return <p className="mb-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-xs text-blue-700">{children}</p>;
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="mb-4 text-base font-bold">{title}</h2>{children}</section>;
}

function I18nFlow() {
  const { t } = useI18n();
  return <Card title="I18n static"><div className="flex items-start justify-between gap-4"><div><p className="font-semibold">{t('demo.title')}</p><p className="mt-1 text-sm text-slate-500">{t('demo.description')}</p></div><LanguageSwitcher /></div></Card>;
}

function UploadFlow() {
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [progress, setProgress] = useState(0);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file)); setName(file.name); setProgress(0);
  }
  function simulate() {
    setProgress(25);
    window.setTimeout(() => setProgress(65), 250);
    window.setTimeout(() => setProgress(100), 600);
  }
  return <Card title="Upload ảnh async">
    <DemoNote>Demo cục bộ: chọn → preview → upload/progress → nhận URL. API thật dùng temp_id và polling.</DemoNote>
    <div className="flex items-center gap-4">
      <label className="flex h-24 w-24 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-center text-xs font-semibold text-slate-500">
        {preview ? <img src={preview} alt="Preview" className="h-full w-full object-cover" /> : 'Chọn ảnh'}
        <input className="hidden" type="file" accept="image/*" onChange={pick} />
      </label>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{name || 'Chưa chọn file'}</p><div className="my-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-primary-600 transition-all" style={{ width: `${progress}%` }} /></div><button disabled={!preview || (progress > 0 && progress < 100)} onClick={simulate} className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white disabled:bg-slate-300">{progress === 100 ? 'Upload lại' : 'Upload ảnh'}</button></div>
    </div>
  </Card>;
}

function ProfileFlow() {
  const [name, setName] = useState('Nguyễn An');
  const [bio, setBio] = useState('Đang xây một sản phẩm mới.');
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return <Card title="Profile & account">
    <div className="mb-5 flex items-center gap-3"><UserAvatar name={name || '?'} size={56} online /><div><p className="font-bold">{name || 'Chưa có tên'}</p><button className="text-xs font-semibold text-primary-600">Đổi ảnh đại diện</button></div></div>
    {saved && <div className="success-banner">Đã mô phỏng lưu hồ sơ.</div>}
    <div className="form-group"><label>Họ tên</label><input value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} /></div>
    <div className="form-group"><label>Giới thiệu</label><input value={bio} onChange={(e) => { setBio(e.target.value); setSaved(false); }} /></div>
    <div className="flex gap-2"><button onClick={() => setSaved(true)} className="submit-btn">Lưu hồ sơ</button><button onClick={() => setConfirm(true)} className="rounded-xl border border-red-200 px-4 text-xs font-bold text-red-600">Vô hiệu hóa</button></div>
    {confirm && <ConfirmDialog title="Vô hiệu hóa tài khoản?" message="API thật sẽ yêu cầu nhập lại mật khẩu và revoke toàn bộ session." danger onCancel={() => setConfirm(false)} onConfirm={() => setConfirm(false)} />}
  </Card>;
}

type DemoMessage = { id: number; mine: boolean; content: string; time: string };
function MessagesFlow() {
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<DemoMessage[]>([
    { id: 1, mine: false, content: 'Chào bạn, mình vừa xem hồ sơ.', time: '09:40' },
    { id: 2, mine: true, content: 'Chào An! Mình có thể giúp gì?', time: '09:41' },
  ]);
  function send() {
    const content = draft.trim(); if (!content) return;
    setMessages((items) => [...items, { id: Date.now(), mine: true, content, time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) }]);
    setDraft(''); setTyping(false);
  }
  return <Card title="Messages 1-1">
    <DemoNote>Demo UI realtime. Backend đã có conversation, pagination, unread/read receipt, delete và typing.</DemoNote>
    <div className="mb-3 flex items-center gap-3 border-b border-slate-100 pb-3"><UserAvatar name="Nguyễn An" size={42} online /><div><p className="text-sm font-bold">Nguyễn An</p><p className="text-xs text-emerald-600">Đang hoạt động</p></div></div>
    <div className="mb-3 h-52 space-y-2 overflow-y-auto rounded-xl bg-slate-50 p-3">{messages.map((message) => <div key={message.id} className={`flex ${message.mine ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[78%] rounded-2xl px-3 py-2 text-sm ${message.mine ? 'bg-primary-600 text-white' : 'bg-white text-slate-700 shadow-sm'}`}><p>{message.content}</p><p className={`mt-1 text-[10px] ${message.mine ? 'text-blue-100' : 'text-slate-400'}`}>{message.time}{message.mine ? ' · Đã đọc' : ''}</p></div></div>)}</div>
    {typing && <p className="mb-2 text-xs text-slate-400">Bạn đang nhập…</p>}
    <div className="flex gap-2"><input value={draft} onChange={(e) => { setDraft(e.target.value); setTyping(Boolean(e.target.value)); }} onKeyDown={(e) => { if (e.key === 'Enter') send(); }} placeholder="Nhập tin nhắn" className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-primary-500" /><button onClick={send} className="rounded-xl bg-primary-600 px-4 py-2 text-sm font-bold text-white">Gửi</button></div>
  </Card>;
}

function PlansFlow() {
  const plans = useMemo(() => [{ id: 'FREE', price: '0đ', quota: 10 }, { id: 'BASIC', price: '99.000đ', quota: 100 }, { id: 'PRO', price: '249.000đ', quota: 500 }], []);
  const [selected, setSelected] = useState('BASIC');
  const [used, setUsed] = useState(37);
  const plan = plans.find((item) => item.id === selected)!;
  return <Card title="Plans, subscription & quota">
    <div className="grid grid-cols-3 gap-2">{plans.map((item) => <button key={item.id} onClick={() => { setSelected(item.id); setUsed(Math.min(used, item.quota)); }} className={`rounded-xl border p-3 text-left ${selected === item.id ? 'border-primary-500 bg-primary-50' : 'border-slate-200'}`}><p className="text-xs font-bold">{item.id}</p><p className="mt-1 text-sm">{item.price}</p></button>)}</div>
    <div className="mt-4"><div className="mb-1 flex justify-between text-xs"><span>Quota đã dùng</span><b>{used}/{plan.quota}</b></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${Math.min(100, used / plan.quota * 100)}%` }} /></div></div>
  </Card>;
}

export default function FeatureFlowsTab() {
  return <div className="space-y-5">
    <DemoNote>Các card dưới đây dùng dữ liệu mock để xem UI ngay. Route/API thật được ghi trong README từng feature.</DemoNote>
    <div className="grid gap-5 md:grid-cols-2"><I18nFlow /><PlansFlow /><UploadFlow /><ProfileFlow /><MessagesFlow /><Card title="Google Analytics 4"><p className="text-sm text-slate-600">GA4 đã mount toàn app và tự gửi page_view khi đổi route. Không có UI runtime cần thao tác.</p></Card></div>
    <NotificationsDemo />
    <div className="text-center"><Link href="/notifications" className="text-sm font-semibold text-primary-600">Mở Notifications dùng API thật →</Link></div>
  </div>;
}
