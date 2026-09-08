import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold mb-2">Auth Boilerplate</h1>
        <p className="text-slate-500 mb-6">
          Next.js standalone runtime for this boilerplate. Xem toàn bộ component dùng chung và
          form auth đã wire chức năng tại trang playground.
        </p>
        <div className="flex justify-center gap-3">
          <Link href="/playground" className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 transition-colors">Mở Components Playground</Link>
          <Link href="/notifications/demo" className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-slate-300 bg-white font-semibold hover:bg-slate-50">Demo thông báo</Link>
        </div>
      </div>
    </main>
  );
}
