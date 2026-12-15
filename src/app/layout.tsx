import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'Midnight Void',
  description: '한밤중, 오직 이야기에만 빠져드는 시간. BL, GL, 로맨스 무료 웹소설 연재 공간',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'MIDNIGHT VOID',
  },
};

export const viewport: Viewport = {
  themeColor: '#090a0f',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="dark">
      <body className="min-h-screen bg-[#090a0f] text-zinc-100 antialiased">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}