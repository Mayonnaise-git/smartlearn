import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SmartLearn — Gamified LMS for CITCS | PLMun',
  description: 'A scalable, gamified Learning Management System replacing traditional classrooms with quests, XP, badges, leaderboards, and guilds for CITCS programs at PLMun.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#07130e] text-[#e8f5e9] selection:bg-emerald-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
