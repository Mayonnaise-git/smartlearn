import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#07130e',
};

export const metadata: Metadata = {
  title: 'SmartLearn — Gamified LMS for CITCS | PLMun',
  description: 'A scalable, gamified Learning Management System replacing traditional classrooms with quests, XP, badges, leaderboards, and guilds for CITCS programs at PLMun.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'SmartLearn',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#07130e] text-[#e8f5e9] selection:bg-emerald-500 selection:text-white">
        <div className="smartlearn-atmosphere" aria-hidden="true">
          <div className="smartlearn-sun" />
          <div className="smartlearn-cloud smartlearn-cloud-a" />
          <div className="smartlearn-cloud smartlearn-cloud-b" />
          <div className="smartlearn-cloud smartlearn-cloud-c" />
          <div className="smartlearn-cloud smartlearn-cloud-d" />
        </div>
        <div className="relative z-[1] min-h-screen">{children}</div>
      </body>
    </html>
  );
}
