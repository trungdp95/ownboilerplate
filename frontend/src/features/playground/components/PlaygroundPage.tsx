'use client';

import { Suspense, useState } from 'react';

import BackButton from '@/shared/components/BackButton';
import { Skeleton } from '@/shared/components/Skeleton';
import UserAvatar from '@/shared/components/UserAvatar';
import ContextMenu, { ContextMenuItem } from '@/shared/components/ContextMenu';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import InfoDialog from '@/shared/components/InfoDialog';
import BottomSheet from '@/shared/components/BottomSheet';
import InPagePanel from '@/shared/components/InPagePanel';
import HoverExpandCard from '@/shared/components/HoverExpandCard';
import { ImageGalleryModal } from '@/shared/components/ImageGallery';
import { useImageNavigation } from '@/shared/hooks/useImageNavigation';

import LoginForm from '@/features/auth/components/LoginForm';
import RegisterForm from '@/features/auth/components/RegisterForm';
import ForgotPasswordForm from '@/features/auth/components/ForgotPasswordForm';
import ResetPasswordForm from '@/features/auth/components/ResetPasswordForm';
import { usePayment } from '@/features/payment/hooks/usePayment';
import FeatureFlowsTab from './FeatureFlowsTab';
import ExtractedComponentsDemo from './ExtractedComponentsDemo';

const GALLERY_IMAGES = [
  { image_url: 'https://picsum.photos/id/1015/1200/800', caption: 'Nhà phố mặt tiền', image_type: 'exterior' },
  { image_url: 'https://picsum.photos/id/1016/1200/800', caption: 'Phòng khách', image_type: 'interior' },
  { image_url: 'https://picsum.photos/id/1018/1200/800', caption: 'Sân vườn', image_type: 'exterior' },
];

const CARDS = [
  { id: 1, img: 'https://picsum.photos/id/1031/600/500', title: 'Căn hộ Quận 2', price: '3.2 tỷ' },
  { id: 2, img: 'https://picsum.photos/id/1032/600/500', title: 'Nhà phố Thủ Đức', price: '5.8 tỷ' },
  { id: 3, img: 'https://picsum.photos/id/1035/600/500', title: 'Biệt thự Q9', price: '12.5 tỷ' },
];

type Tab = 'shared' | 'auth' | 'payment' | 'flows';
type AuthTab = 'login' | 'register' | 'forgot' | 'reset';

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
      <h2 className="text-base font-bold mb-1">{title}</h2>
      {desc && <p className="text-sm text-slate-500 mb-4">{desc}</p>}
      {!desc && <div className="mb-4" />}
      {children}
    </section>
  );
}

function SharedComponentsTab() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmResult, setConfirmResult] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoIcon, setInfoIcon] = useState<'success' | 'info' | 'warning'>('success');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const gallery = useImageNavigation(GALLERY_IMAGES.length);
  const [online, setOnline] = useState(true);

  const menuItems: ContextMenuItem[] = [
    { label: 'Chỉnh sửa', onClick: () => setConfirmResult('Đã bấm "Chỉnh sửa"') },
    { label: 'Chia sẻ', onClick: () => setConfirmResult('Đã bấm "Chia sẻ"') },
    { label: 'Xóa', danger: true, onClick: () => setConfirmOpen(true) },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Section title="BackButton" desc="variant light/dark">
        <div className="flex items-center gap-3">
          <BackButton onClick={() => setConfirmResult('Back (light) clicked')} />
          <div className="bg-slate-800 rounded-xl p-1">
            <BackButton variant="dark" onClick={() => setConfirmResult('Back (dark) clicked')} />
          </div>
        </div>
      </Section>

      <Section title="Skeleton" desc="Trạng thái loading placeholder">
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Section>

      <Section title="UserAvatar" desc="Ảnh thật, fallback initials có màu theo tên, badge online/offline">
        <div className="flex items-center gap-4 flex-wrap">
          <UserAvatar src="https://i.pravatar.cc/150?img=12" name="Trung Đặng" size={56} online={online} />
          <UserAvatar name="Nguyễn Văn A" size={56} online={false} />
          <UserAvatar name="Lê Thị Bích" size={44} />
          <UserAvatar name="?" size={44} />
          <button
            onClick={() => setOnline((v) => !v)}
            className="text-xs font-semibold text-primary-600 hover:underline"
          >
            Toggle online (avatar 1)
          </button>
        </div>
      </Section>

      <Section title="ContextMenu" desc="Menu dropdown, đóng khi click ra ngoài">
        <div className="relative inline-block">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50"
          >
            Mở menu ⋯
          </button>
          {menuOpen && <ContextMenu items={menuItems} onClose={() => setMenuOpen(false)} />}
        </div>
      </Section>

      <Section title="ConfirmDialog" desc="Hộp thoại xác nhận, có biến thể danger">
        <button
          onClick={() => setConfirmOpen(true)}
          className="px-4 py-2 rounded-xl bg-red-50 text-red-600 text-sm font-semibold hover:bg-red-100"
        >
          Xóa mục này
        </button>
        {confirmOpen && (
          <ConfirmDialog
            title="Xóa tin đăng?"
            message="Hành động này không thể hoàn tác. Bạn có chắc chắn muốn xóa?"
            danger
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => {
              setConfirmOpen(false);
              setConfirmResult('Đã xác nhận xóa');
            }}
          />
        )}
      </Section>

      <Section title="InfoDialog" desc="Thông báo dạng bottom sheet, 3 icon variant">
        <div className="flex gap-2 flex-wrap">
          {(['success', 'info', 'warning'] as const).map((v) => (
            <button
              key={v}
              onClick={() => { setInfoIcon(v); setInfoOpen(true); }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 capitalize"
            >
              {v}
            </button>
          ))}
        </div>
        <InfoDialog
          open={infoOpen}
          onClose={() => setInfoOpen(false)}
          icon={infoIcon}
          message={`Đây là thông báo dạng "${infoIcon}".`}
        />
      </Section>

      <Section title="BottomSheet" desc="Sheet trượt lên từ dưới, vuốt xuống để đóng (mobile)">
        <button
          onClick={() => setSheetOpen(true)}
          className="px-4 py-2 rounded-xl bg-primary-600 text-white text-sm font-semibold hover:bg-primary-700"
        >
          Mở BottomSheet
        </button>
        <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Tuỳ chọn">
          <div className="px-5 py-4 text-sm text-slate-600 space-y-3">
            <p>Nội dung tuỳ ý bên trong BottomSheet.</p>
            <button
              onClick={() => setSheetOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 font-semibold"
            >
              Đóng
            </button>
          </div>
        </BottomSheet>
      </Section>

      <Section title="InPagePanel" desc="Panel full-screen trượt từ phải, đóng bằng Esc hoặc nút back">
        <button
          onClick={() => setPanelOpen(true)}
          className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50"
        >
          Mở InPagePanel
        </button>
        {panelOpen && (
          <InPagePanel title="Chi tiết" onClose={() => setPanelOpen(false)}>
            <div className="p-5 text-sm text-slate-600">
              Nội dung panel — thường dùng cho trang chi tiết trong mobile flow.
            </div>
          </InPagePanel>
        )}
      </Section>

      <Section title="HoverExpandCard" desc="Card ảnh, hover để zoom + overlay tối">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {CARDS.map((c) => (
            <HoverExpandCard
              key={c.id}
              href="#"
              imageSrc={c.img}
              imageAlt={c.title}
              minHeight="160px"
              badges={<span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">Mới</span>}
            >
              <p className="text-sm font-bold truncate">{c.title}</p>
              <p className="text-xs text-slate-500">{c.price}</p>
            </HoverExpandCard>
          ))}
        </div>
      </Section>

      <Section title="ImageGalleryModal + useImageNavigation" desc="Xem ảnh full-screen, điều hướng bằng phím ← → hoặc nút">
        <button
          onClick={() => setGalleryOpen(true)}
          className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold hover:bg-slate-50"
        >
          Mở gallery ({GALLERY_IMAGES.length} ảnh)
        </button>
        <ImageGalleryModal
          images={GALLERY_IMAGES}
          currentIndex={gallery.currentIndex}
          onIndexChange={gallery.goTo}
          isOpen={galleryOpen}
          onClose={() => setGalleryOpen(false)}
        />
      </Section>

      {confirmResult && (
        <div className="md:col-span-2 text-xs text-slate-500 bg-slate-100 rounded-xl px-4 py-2">
          Sự kiện gần nhất: {confirmResult}
        </div>
      )}
      <div className="md:col-span-2"><ExtractedComponentsDemo /></div>
    </div>
  );
}

function AuthTabContent() {
  const [tab, setTab] = useState<AuthTab>('login');
  const tabs: { key: AuthTab; label: string }[] = [
    { key: 'login', label: 'Đăng nhập' },
    { key: 'register', label: 'Đăng ký' },
    { key: 'forgot', label: 'Quên mật khẩu' },
    { key: 'reset', label: 'Đặt lại mật khẩu' },
  ];

  return (
    <div className="max-w-md mx-auto">
      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-5">
        Form gọi thẳng API thật qua <code>NEXT_PUBLIC_API_URL</code>. Chưa chạy backend thì submit sẽ
        báo lỗi kết nối — đó là hành vi đúng, không phải bug. Chạy <code>fastapi</code> hoặc{' '}
        <code>backend/nodejs</code> để thấy login thành công thật sự.
      </p>
      <div className="flex gap-1 mb-5 bg-slate-100 rounded-xl p-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === t.key ? 'bg-white shadow text-primary-600' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm">
        {tab === 'login' && <LoginForm />}
        {tab === 'register' && <RegisterForm />}
        {tab === 'forgot' && <ForgotPasswordForm />}
        {tab === 'reset' && <ResetPasswordForm />}
      </div>
    </div>
  );
}

function PaymentTabContent() {
  const payment = usePayment();

  return (
    <div className="max-w-md mx-auto">
      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-5">
        Feature payment mới có hook + service, chưa có UI component sẵn. Demo dưới đây gọi thẳng{' '}
        <code>usePayment()</code> để minh hoạ luồng trạng thái (idle → creating → pending → paid/expired).
      </p>
      <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-500">Trạng thái</span>
          <span className="font-bold capitalize">{payment.status}</span>
        </div>
        {payment.error && <div className="error-banner">{payment.error}</div>}
        {payment.request && (
          <div className="text-xs text-slate-600 bg-slate-50 rounded-xl p-3 space-y-1">
            <div>Mã tham chiếu: <b>{payment.request.ref_code}</b></div>
            <div>Số tiền: <b>{payment.request.amount.toLocaleString('vi-VN')}đ</b></div>
            <div>Hết hạn: <b>{new Date(payment.request.expires_at).toLocaleString('vi-VN')}</b></div>
          </div>
        )}
        <div className="flex gap-2">
          <button
            onClick={() => payment.createPayment('BASIC', 30)}
            disabled={payment.status === 'creating' || payment.status === 'pending'}
            className="submit-btn"
          >
            Tạo yêu cầu thanh toán
          </button>
        </div>
        {payment.request && (
          <button onClick={() => payment.cancelPayment(payment.request!.request_id)} className="back-btn">
            Hủy yêu cầu
          </button>
        )}
      </div>
    </div>
  );
}

export default function PlaygroundPage() {
  const [tab, setTab] = useState<Tab>('shared');

  return (
    <main className="min-h-screen">
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between">
          <h1 className="text-lg font-bold">Components Playground</h1>
          <nav className="flex max-w-[65vw] gap-1 overflow-x-auto bg-slate-100 rounded-xl p-1">
            {([
              ['shared', 'Shared UI'],
              ['auth', 'Auth Forms'],
              ['payment', 'Payment'],
              ['flows', 'Feature Flows'],
            ] as [Tab, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  tab === key ? 'bg-white shadow text-primary-600' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 py-8">
        {tab === 'shared' && <SharedComponentsTab />}
        {tab === 'auth' && (
          <Suspense fallback={null}>
            <AuthTabContent />
          </Suspense>
        )}
        {tab === 'payment' && <PaymentTabContent />}
        {tab === 'flows' && <FeatureFlowsTab />}
      </div>
    </main>
  );
}
