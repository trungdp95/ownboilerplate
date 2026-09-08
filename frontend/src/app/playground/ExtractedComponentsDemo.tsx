'use client';

import { useCallback, useState } from 'react';
import Accordion from '@/shared/components/Accordion';
import Button from '@/shared/components/Button';
import ChatBubble from '@/shared/components/ChatBubble';
import CountdownTimer from '@/shared/components/CountdownTimer';
import FormField from '@/shared/components/FormField';
import OtpInput from '@/shared/components/OtpInput';
import PasswordStrength from '@/shared/components/PasswordStrength';
import Toast from '@/shared/components/Toast';
import TypingIndicator from '@/shared/components/TypingIndicator';

export default function ExtractedComponentsDemo() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [running, setRunning] = useState(false);
  const stopTimer = useCallback(() => setRunning(false), []);
  function simulate() { setLoading(true); window.setTimeout(() => { setLoading(false); setToast(true); }, 700); }
  return <div className="mt-5 grid gap-5 md:grid-cols-2">
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">Button + FormField</h2><div className="space-y-3"><FormField label="Email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" hint="Hỗ trợ leading, trailing và error." /><FormField label="Mật khẩu" type="password" value={password} onChange={(event) => setPassword(event.target.value)} /><PasswordStrength value={password} /><div className="flex gap-2"><Button loading={loading} onClick={simulate}>Lưu</Button><Button variant="outline">Hủy</Button></div></div></section>
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">OTP Input</h2><OtpInput value={otp} onChange={setOtp} /><p className="mt-3 text-xs text-slate-500">Giá trị: {otp || '—'} · hỗ trợ paste và tự chuyển ô.</p></section>
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">Accordion</h2><Accordion items={[{ id: 'a', title: 'Component này dùng ở đâu?', content: 'FAQ, settings, bộ lọc nâng cao hoặc nội dung thu gọn.' }, { id: 'b', title: 'Có mở nhiều mục được không?', content: 'Có, bật prop allowMultiple khi cần.' }]} /></section>
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">Countdown Timer</h2><div className="flex items-center gap-4"><CountdownTimer key={timerKey} seconds={15} running={running} onTimeout={stopTimer} /><div className="space-y-2"><Button onClick={() => setRunning((value) => !value)}>{running ? 'Tạm dừng' : 'Bắt đầu'}</Button><Button variant="ghost" onClick={() => { setRunning(false); setTimerKey((key) => key + 1); }}>Đặt lại</Button></div></div></section>
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-4 font-bold">ChatBubble + TypingIndicator</h2><div className="space-y-2 rounded-xl bg-slate-50 p-3"><ChatBubble meta="10:24">Tin nhắn nhận được</ChatBubble><ChatBubble mine meta="10:25 · Đã đọc">Tin nhắn của tôi</ChatBubble><TypingIndicator /></div></section>
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><h2 className="mb-2 font-bold">Toast</h2><p className="mb-4 text-sm text-slate-500">Thông báo tự đóng, hỗ trợ success/info/danger.</p><Button onClick={() => setToast(true)}>Hiện toast</Button></section>
    <Toast open={toast} message="Đã lưu thay đổi" onClose={() => setToast(false)} />
  </div>;
}
