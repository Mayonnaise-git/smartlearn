'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  ExternalLink,
  FlaskConical,
  PlaySquare,
  Printer,
  ScrollText,
  Sparkles,
  X,
} from 'lucide-react';
import {
  StudyScrollMaterial,
  StudyTermPeriod,
  STUDY_TERM_META,
  getStudentScrollTimeStatus,
  inferStudyTermFromWeek,
  isScrollVisibleToStudent,
  resolveScrollWeek,
} from '@/lib/study-scrolls';

type ArchiveFilter = 'all' | StudyTermPeriod | 'past';
type TypeFilter = 'all' | 'notes' | 'videos' | 'labs';

interface StudyHallViewProps {
  subjectCode: string;
  subjectName: string;
  activeWeek: number;
  materials: StudyScrollMaterial[];
  readScrollIds: Set<string>;
  onToggleRead: (scrollId: string, nextRead: boolean) => void;
  onBack: () => void;
}

function estimateReadMinutes(material: StudyScrollMaterial): number {
  if (material.materialType === 'handout') return 25;
  if (material.materialType === 'video' || material.materialType === 'link') return 12;
  return 15;
}

function getCategoryMeta(material: StudyScrollMaterial) {
  if (material.materialType === 'handout') {
    return {
      label: 'LAB HANDOUT',
      pillClass: 'bg-[#1a6b54] text-[#ecfdf5] border-[#34d399]/60',
      icon: FlaskConical,
    };
  }
  if (material.materialType === 'video' || material.materialType === 'link') {
    return {
      label: 'VIDEO GUIDE',
      pillClass: 'bg-[#74224a] text-[#fdf2f8] border-[#f472b6]/50',
      icon: PlaySquare,
    };
  }
  return {
    label: 'LECTURE NOTES',
    pillClass: 'bg-[#1d4d82] text-[#eff6ff] border-[#60a5fa]/50',
    icon: BookOpen,
  };
}

function matchesTypeFilter(material: StudyScrollMaterial, filter: TypeFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'notes') return material.materialType === 'notes' || material.materialType === 'slides';
  if (filter === 'videos') return material.materialType === 'video' || material.materialType === 'link';
  if (filter === 'labs') return material.materialType === 'handout';
  return true;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function StudyHallView({
  subjectCode,
  subjectName,
  activeWeek,
  materials,
  readScrollIds,
  onToggleRead,
  onBack,
}: StudyHallViewProps) {
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [selectedScroll, setSelectedScroll] = useState<StudyScrollMaterial | null>(null);

  // Only unlocked scrolls (Week <= activeWeek or professor Advance Study) — zero future spoilers!
  const unlockedMaterials = useMemo(
    () =>
      materials
        .filter((m) => isScrollVisibleToStudent(m, activeWeek))
        .sort((a, b) => {
          const wA = resolveScrollWeek(a);
          const wB = resolveScrollWeek(b);
          // Pin current week first, then past weeks chronologically
          const rA = wA === activeWeek ? 0 : wA > activeWeek ? 1 : 2;
          const rB = wB === activeWeek ? 0 : wB > activeWeek ? 1 : 2;
          if (rA !== rB) return rA - rB;
          if (wA !== wB) return wA - wB;
          const order: Record<string, number> = { notes: 0, slides: 1, video: 2, link: 3, handout: 4 };
          return (order[a.materialType] ?? 5) - (order[b.materialType] ?? 5);
        }),
    [materials, activeWeek]
  );

  // Materials matching the left building's Archive / Term filter
  const archiveFiltered = useMemo(() => {
    return unlockedMaterials.filter((item) => {
      const week = resolveScrollWeek(item);
      if (archiveFilter === 'all') return true;
      if (archiveFilter === 'past') return getStudentScrollTimeStatus(item, activeWeek) === 'past';
      return inferStudyTermFromWeek(week) === archiveFilter;
    });
  }, [unlockedMaterials, archiveFilter, activeWeek]);

  // Final materials after applying the right Kiosk's type filter
  const displayedMaterials = useMemo(
    () => archiveFiltered.filter((m) => matchesTypeFilter(m, typeFilter)),
    [archiveFiltered, typeFilter]
  );

  const totalUnlocked = unlockedMaterials.length;
  const readCount = useMemo(
    () => unlockedMaterials.filter((m) => readScrollIds.has(m.id)).length,
    [unlockedMaterials, readScrollIds]
  );
  const unreadRemaining = Math.max(0, totalUnlocked - readCount);
  const progressPct = totalUnlocked > 0 ? Math.round((readCount / totalUnlocked) * 100) : 0;

  const countsByType = useMemo(() => {
    return {
      all: archiveFiltered.length,
      notes: archiveFiltered.filter((m) => matchesTypeFilter(m, 'notes')).length,
      videos: archiveFiltered.filter((m) => matchesTypeFilter(m, 'videos')).length,
      labs: archiveFiltered.filter((m) => matchesTypeFilter(m, 'labs')).length,
    };
  }, [archiveFiltered]);

  const handlePrintScroll = (item: StudyScrollMaterial) => {
    const win = window.open('', '_blank', 'width=860,height=720');
    if (!win) return;
    const week = resolveScrollWeek(item);
    const term = STUDY_TERM_META[inferStudyTermFromWeek(week)].label;
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(item.title)} — SmartLearn Study Scroll</title>
  <style>
    body { font-family: Georgia, serif; color: #1f1710; background: #fbf6e9; margin: 36px; line-height: 1.6; }
    h1 { margin: 0 0 6px; font-size: 24px; color: #2a1a0a; }
    .meta { font-family: system-ui, sans-serif; font-size: 12px; color: #6b543b; margin-bottom: 18px; border-bottom: 2px solid #c7a266; padding-bottom: 10px; }
    pre { background: #181a1f; color: #e2f5ea; padding: 14px; border-radius: 6px; overflow-x: auto; font-size: 13px; }
    .content { white-space: pre-wrap; font-size: 15px; }
    .link { margin-top: 16px; font-family: system-ui, sans-serif; font-size: 13px; }
  </style>
</head>
<body>
  <h1>${escapeHtml(item.title)}</h1>
  <div class="meta">SmartLearn ${escapeHtml(subjectCode)} · ${escapeHtml(term)} · Week ${week} · Posted by ${escapeHtml(item.authorName)}</div>
  <div class="content">${escapeHtml(item.content)}</div>
  ${item.codeSnippet ? `<pre><code>${escapeHtml(item.codeSnippet)}</code></pre>` : ''}
  ${item.attachmentUrl ? `<div class="link"><strong>Reference Resource:</strong> ${escapeHtml(item.attachmentLabel || item.attachmentUrl)} (${escapeHtml(item.attachmentUrl)})</div>` : ''}
</body>
</html>`;
    win.document.open();
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  };

  return (
    <div className="relative overflow-hidden border-2 border-[#7b5830] bg-[#08150f] shadow-[0_12px_36px_rgba(0,0,0,0.65)]">
      {/* Subtle keyframe animations to make the Study Hall forest & lanterns feel alive */}
      <style>{`
        @keyframes sh-lantern-pulse {
          0%, 100% { opacity: 0.48; transform: scale(1); }
          50% { opacity: 0.85; transform: scale(1.12); }
        }
        @keyframes sh-smoke-rise {
          0% { opacity: 0; transform: translate(0, 0) scale(0.75); }
          30% { opacity: 0.45; }
          100% { opacity: 0; transform: translate(14px, -36px) scale(1.55); }
        }
        @keyframes sh-firefly {
          0%, 100% { opacity: 0.25; transform: translate(0, 0); }
          40% { opacity: 0.95; transform: translate(8px, -10px); }
          75% { opacity: 0.55; transform: translate(-6px, -4px); }
        }
      `}</style>

      {/* ── FULL-SCENE PIXEL ART BACKDROP LAYER ── */}
      <div className="relative">
        {/* Background pixel-art landscape image */}
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-top opacity-95"
          style={{
            backgroundImage: "url('/images/study-hall-scene.jpg')",
            imageRendering: 'pixelated',
          }}
        />
        {/* Soft vignette for crisp readability of header & bottom scrolls */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#06120c]/88 via-[#07150e]/20 to-[#06120c]/96" />

        {/* Animated Ambient Lantern Glows & Chimney Smoke & Fireflies */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Chimney smoke puffs */}
          <span
            className="absolute left-[21%] top-[14%] h-7 w-7 rounded-full bg-slate-200/35 blur-md"
            style={{ animation: 'sh-smoke-rise 4.6s ease-out infinite' }}
          />
          <span
            className="absolute left-[22.5%] top-[12%] h-9 w-9 rounded-full bg-slate-100/25 blur-lg"
            style={{ animation: 'sh-smoke-rise 5.4s ease-out 1.8s infinite' }}
          />

          {/* Glowing amber lantern halos */}
          <span
            className="absolute left-[7%] top-[24%] h-14 w-14 rounded-full bg-amber-400/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.2s ease-in-out infinite' }}
          />
          <span
            className="absolute left-[50.5%] top-[44%] h-14 w-14 rounded-full bg-amber-300/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 2.8s ease-in-out 0.6s infinite' }}
          />
          <span
            className="absolute left-[61%] top-[43%] h-14 w-14 rounded-full bg-amber-300/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.5s ease-in-out 1.1s infinite' }}
          />
          <span
            className="absolute right-[7%] top-[25%] h-16 w-16 rounded-full bg-amber-400/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.0s ease-in-out 0.4s infinite' }}
          />

          {/* Floating forest fireflies */}
          {[
            { left: '14%', top: '20%', delay: '0s', dur: '4.5s' },
            { left: '44%', top: '16%', delay: '1.2s', dur: '5.2s' },
            { left: '56%', top: '30%', delay: '0.5s', dur: '4.1s' },
            { left: '78%', top: '18%', delay: '2.0s', dur: '5.5s' },
            { left: '89%', top: '42%', delay: '0.9s', dur: '4.8s' },
          ].map((f, idx) => (
            <span
              key={idx}
              className="absolute h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_2px_rgba(253,224,71,0.85)]"
              style={{
                left: f.left,
                top: f.top,
                animation: `sh-firefly ${f.dur} ease-in-out ${f.delay} infinite`,
              }}
            />
          ))}
        </div>

        {/* ── FOREGROUND INTERACTIVE CONTENT ── */}
        <div className="relative z-10 space-y-5 p-4 sm:p-6">
          {/* 1. TOP HEADER BAR */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex w-fit items-center gap-2 border-2 border-[#b78d4a] bg-gradient-to-b from-[#4f341b] to-[#342110] px-3.5 py-2 text-[11px] font-black uppercase tracking-wider text-amber-100 shadow-[0_3px_0_#1a0f06] transition hover:brightness-110"
            >
              <ArrowLeft size={14} className="text-amber-300" />
              <span>Back to Realms</span>
            </button>

            <div className="flex-1 text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-[0.14em] text-emerald-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] sm:text-base">
                  <BookOpen size={17} className="text-amber-300" />
                  <span>Study Hall · Prepare Before Entering the Realms</span>
                </span>
                <span className="border border-amber-400/80 bg-[#2d1c0c]/90 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200 shadow">
                  {subjectCode} — {subjectName}
                </span>
              </div>
              <p className="mx-auto mt-1.5 max-w-2xl text-[11px] leading-4 text-emerald-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                Review this week&apos;s Lecture Notes, Video Guides &amp; Lab Handouts before challenging a Realm. New weekly scrolls drop automatically every Sunday at 5:00 PM.
              </p>
            </div>

            <div className="hidden w-[132px] shrink-0 sm:block" aria-hidden="true" />
          </div>

          {/* 2. TWO INTERACTIVE WOODEN BUILDINGS (ARCHIVE LODGE + FILTER KIOSK) */}
          <div className="grid items-stretch gap-4 pt-2 lg:grid-cols-12">
            {/* LEFT BUILDING: STUDY HALL ARCHIVE */}
            <div className="flex flex-col justify-between border-2 border-[#7b552c] bg-gradient-to-b from-[#25180d]/88 via-[#1e130a]/85 to-[#170f08]/92 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-[1px] lg:col-span-7">
              <div className="flex flex-col items-center text-center">
                {/* Wooden Roof Sign */}
                <div className="border-2 border-[#c39856] bg-gradient-to-b from-[#694423] to-[#452b14] px-5 py-1.5 shadow-[0_4px_0_#1e1107]">
                  <span className="text-xs font-black uppercase tracking-[0.18em] text-amber-100">
                    Study Hall Archive
                  </span>
                </div>

                {/* Inner Lodge Info */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-amber-300">
                  <span>Term Archive · Week-by-Week</span>
                  <span className="border border-amber-400/60 bg-black/50 px-2 py-0.5 text-emerald-200">
                    [ {totalUnlocked} UNLOCKED · WEEK {activeWeek} ]
                  </span>
                </div>
                <h3 className="mt-1 text-base font-black text-amber-50">
                  Prelims · Midterms · Finals
                </h3>
                <p className="mt-0.5 max-w-md text-[11px] leading-4 text-amber-100/80">
                  Review past weeks anytime without spoilers from future locked Realms.
                </p>
              </div>

              {/* Wooden Step Filter Buttons */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-[#6e4c26]/60 pt-3">
                {(
                  [
                    { id: 'all', label: `ALL (${totalUnlocked})` },
                    { id: 'prelim', label: 'PRELIMS' },
                    { id: 'midterm', label: 'MIDTERMS' },
                    { id: 'finals', label: 'FINALS' },
                    { id: 'past', label: 'PAST ARCHIVE' },
                  ] as const
                ).map((tab) => {
                  const isActive = archiveFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setArchiveFilter(tab.id)}
                      className={`border-2 px-3 py-1.5 text-[10px] font-black uppercase tracking-wider shadow-[0_2px_0_#1a0f06] transition ${
                        isActive
                          ? 'border-amber-300 bg-gradient-to-b from-amber-400 to-amber-500 text-[#261404]'
                          : 'border-[#9a7241] bg-gradient-to-b from-[#55391e] to-[#392512] text-amber-100 hover:border-amber-300 hover:brightness-110'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RIGHT BUILDING: FILTER SCROLLS KIOSK */}
            <div className="flex flex-col justify-between border-2 border-[#8c592c] bg-gradient-to-b from-[#2b1a0c]/88 via-[#21140a]/86 to-[#190f07]/92 p-4 shadow-[0_8px_24px_rgba(0,0,0,0.6)] backdrop-blur-[1px] lg:col-span-5">
              <div className="flex flex-col items-center">
                {/* Hanging Chain Wooden Sign */}
                <div className="border-2 border-[#c99b55] bg-gradient-to-b from-[#7a4b22] to-[#4f2e12] px-5 py-1.5 shadow-[0_4px_0_#1e1107]">
                  <span className="text-xs font-black uppercase tracking-[0.18em] text-amber-100">
                    Filter Scrolls
                  </span>
                </div>

                {/* 2x2 Kiosk Filter Grid */}
                <div className="mt-3.5 grid w-full max-w-sm grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTypeFilter('all')}
                    className={`flex items-center justify-center gap-1.5 border-2 px-3 py-2 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#160c04] transition ${
                      typeFilter === 'all'
                        ? 'border-amber-300 bg-gradient-to-b from-[#8b5d22] to-[#5e3d12] text-amber-100 ring-1 ring-amber-300/70'
                        : 'border-[#7a5b32] bg-[#302011] text-amber-200/85 hover:border-amber-300'
                    }`}
                  >
                    <ScrollText size={13} className="text-amber-300" />
                    <span>ALL ({countsByType.all})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTypeFilter('notes')}
                    className={`flex items-center justify-center gap-1.5 border-2 px-3 py-2 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#0c1a2e] transition ${
                      typeFilter === 'notes'
                        ? 'border-sky-300 bg-gradient-to-b from-[#2663a6] to-[#194375] text-white ring-1 ring-sky-300/70'
                        : 'border-[#336399] bg-[#163457] text-sky-100 hover:border-sky-300'
                    }`}
                  >
                    <BookOpen size={13} />
                    <span>NOTES ({countsByType.notes})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTypeFilter('videos')}
                    className={`flex items-center justify-center gap-1.5 border-2 px-3 py-2 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#0b261d] transition ${
                      typeFilter === 'videos'
                        ? 'border-emerald-300 bg-gradient-to-b from-[#1f7a60] to-[#135442] text-white ring-1 ring-emerald-300/70'
                        : 'border-[#27705b] bg-[#124536] text-emerald-100 hover:border-emerald-300'
                    }`}
                  >
                    <PlaySquare size={13} />
                    <span>VIDEOS ({countsByType.videos})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setTypeFilter('labs')}
                    className={`flex items-center justify-center gap-1.5 border-2 px-3 py-2 text-[11px] font-black uppercase tracking-wider shadow-[0_3px_0_#2b0b1a] transition ${
                      typeFilter === 'labs'
                        ? 'border-rose-300 bg-gradient-to-b from-[#8f2a57] to-[#631a3b] text-white ring-1 ring-rose-300/70'
                        : 'border-[#802e54] bg-[#4f1932] text-rose-100 hover:border-rose-300'
                    }`}
                  >
                    <FlaskConical size={13} />
                    <span>LABS ({countsByType.labs})</span>
                  </button>
                </div>
              </div>

              <div className="mt-3 border border-[#c39856]/60 bg-[#e8d5b0] px-3 py-1 text-center text-[10px] font-bold text-[#3d2812] shadow-inner">
                {typeFilter === 'all'
                  ? 'Filter study materials by Notes, Videos, or Labs'
                  : `Showing ${displayedMaterials.length} ${typeFilter.toUpperCase()} scroll${displayedMaterials.length === 1 ? '' : 's'}`}
              </div>
            </div>
          </div>

          {/* 3. FOREGROUND UNROLLED PARCHMENT SCROLL CARDS */}
          {displayedMaterials.length > 0 ? (
            <div className="grid gap-4 pt-1 md:grid-cols-2 lg:grid-cols-3">
              {displayedMaterials.map((item, idx) => {
                const cat = getCategoryMeta(item);
                const CatIcon = cat.icon;
                const isRead = readScrollIds.has(item.id);
                const week = resolveScrollWeek(item);
                const estMin = estimateReadMinutes(item);
                const numPrefix = String(idx + 1).padStart(2, '0');
                const cleanSummary = item.content.replace(/\s+/g, ' ').trim();

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedScroll(item)}
                    className="group relative flex flex-col text-left transition duration-200 hover:-translate-y-1 focus:outline-none"
                  >
                    {/* Top Wooden Scroll Roller */}
                    <div className="relative z-10 mx-[-4px] flex h-3.5 items-center justify-between rounded-full border border-[#5a3918] bg-gradient-to-b from-[#d8b174] via-[#b88746] to-[#6e471e] px-1 shadow-md">
                      <span className="h-2.5 w-2.5 rounded-full border border-[#4a2b0d] bg-[#8f5d28]" />
                      <span className="h-2.5 w-2.5 rounded-full border border-[#4a2b0d] bg-[#8f5d28]" />
                    </div>

                    {/* Parchment Body */}
                    <div className="relative flex flex-1 flex-col justify-between border-x-2 border-[#a8844c] bg-gradient-to-b from-[#f5e7c6] via-[#eedbb2] to-[#e0c794] px-4 py-3.5 text-[#2d1f11] shadow-[inset_0_0_22px_rgba(120,82,32,0.22),0_10px_20px_rgba(0,0,0,0.5)]">
                      {/* Decorative golden bookmark ribbon on right */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-[1px] top-6 h-10 w-2 bg-gradient-to-b from-amber-500 to-amber-700 shadow"
                      />

                      <div>
                        {/* Top Badges Row */}
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-[2px] border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider shadow-sm ${cat.pillClass}`}
                          >
                            <CatIcon size={11} />
                            <span>{cat.label}</span>
                          </span>

                          <div className="flex items-center gap-1.5 text-[9px] font-extrabold">
                            <span
                              className={`rounded-[2px] border px-1.5 py-0.5 uppercase ${
                                isRead
                                  ? 'border-emerald-700/60 bg-emerald-100 text-emerald-900'
                                  : 'border-amber-700/50 bg-[#fbf1d8] text-[#7c4209]'
                              }`}
                            >
                              {isRead ? 'READ ✓' : `WEEK ${week} · NEW`}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-[#6b4f2e]">
                              <Clock size={10} />
                              {estMin}m
                            </span>
                          </div>
                        </div>

                        {/* Title */}
                        <h4 className="mt-2.5 text-sm font-black leading-snug text-[#23160a] group-hover:text-[#7c3a04]">
                          {numPrefix}. {item.title}
                        </h4>

                        {/* Concise Description */}
                        <p className="mt-1.5 line-clamp-3 text-[11px] leading-4 text-[#4a3722]">
                          {cleanSummary}
                        </p>
                      </div>

                      {/* Click Prompt */}
                      <div className="mt-3.5 flex items-center justify-between border-t border-[#bfa06a]/60 pt-2 text-[10px]">
                        <span className="italic text-[#6b5030] group-hover:text-[#2c1a08]">
                          ( Click scroll to open )
                        </span>
                        {item.isAdvanceStudy && (
                          <span className="font-black uppercase text-purple-800">Advance Study</span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Wooden Scroll Roller */}
                    <div className="relative z-10 mx-[-4px] flex h-3.5 items-center justify-between rounded-full border border-[#5a3918] bg-gradient-to-b from-[#d8b174] via-[#b88746] to-[#6e471e] px-1 shadow-md">
                      <span className="h-2.5 w-2.5 rounded-full border border-[#4a2b0d] bg-[#8f5d28]" />
                      <span className="h-2.5 w-2.5 rounded-full border border-[#4a2b0d] bg-[#8f5d28]" />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="border-2 border-[#a8844c] bg-gradient-to-b from-[#f4e5c3] to-[#e4cb98] p-6 text-center text-[#2d1f11] shadow-xl">
              <Sparkles className="mx-auto text-amber-700" size={24} />
              <h4 className="mt-2 text-sm font-black uppercase tracking-wider">
                No Study Scrolls Unlocked for This Filter Yet
              </h4>
              <p className="mx-auto mt-1 max-w-lg text-xs leading-5 text-[#4e3922]">
                Future weeks and locked Realms stay tucked away until their Sunday 5:00 PM drop (unless your professor releases an Advance Study scroll) so you can focus stress-free on Week {activeWeek}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setArchiveFilter('all');
                  setTypeFilter('all');
                }}
                className="mt-3 border-2 border-[#7b552c] bg-[#4a2e14] px-4 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-100 hover:brightness-110"
              >
                Show All Unlocked Scrolls ({totalUnlocked})
              </button>
            </div>
          )}

          {/* 4. BOTTOM RPG STUDY PROGRESS BAR */}
          <div className="border-2 border-[#b78d4a] bg-[#0c1724]/95 px-4 py-3 shadow-[0_6px_0_#050a10]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-black uppercase tracking-wider">
              <span className="inline-flex items-center gap-2 text-amber-100">
                <BookOpen size={14} className="text-amber-300" />
                <span>
                  My Study Progress: {readCount} / {totalUnlocked} Read
                </span>
              </span>
              <span className="text-amber-300">
                {unreadRemaining > 0
                  ? `${unreadRemaining} Unread Scroll${unreadRemaining === 1 ? '' : 's'} Remaining · Next Auto-Drop: Sun 5:00 PM`
                  : 'All Unlocked Scrolls Read ✓ · Next Auto-Drop: Sun 5:00 PM'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-1 items-center gap-2.5 min-w-[220px]">
                <div className="relative h-3.5 flex-1 overflow-hidden rounded-full border border-[#8e6d39] bg-[#142336] p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-lime-400 to-amber-300 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-xs font-black text-amber-200">
                  {progressPct}%
                </span>
              </div>

              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-300">
                <CheckCircle2 size={12} />
                <span>Mark scrolls as Read after reviewing</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── PARCHMENT SCROLL READER MODAL (OPENS WHEN ANY SCROLL CARD IS CLICKED) ── */}
      {selectedScroll && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedScroll(null)}
        >
          <div
            className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden border-2 border-[#c39856] bg-gradient-to-b from-[#f8ecd2] via-[#f1e1bc] to-[#e4cd9d] text-[#281a0d] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#b59157] bg-[#362210] px-5 py-4 text-amber-50">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-wider">
                  <span className="border border-amber-400/70 bg-amber-950/80 px-2 py-0.5 text-amber-200">
                    {getCategoryMeta(selectedScroll).label}
                  </span>
                  <span className="border border-emerald-500/60 bg-emerald-950/70 px-2 py-0.5 text-emerald-200">
                    {STUDY_TERM_META[inferStudyTermFromWeek(resolveScrollWeek(selectedScroll))].label} · Week {resolveScrollWeek(selectedScroll)}
                  </span>
                  <span className="text-amber-200/75">Posted by {selectedScroll.authorName}</span>
                </div>
                <h3 className="mt-1.5 text-base font-black text-amber-100 sm:text-lg">
                  {selectedScroll.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedScroll(null)}
                aria-label="Close scroll"
                className="shrink-0 border border-amber-500/50 bg-black/40 p-1.5 text-amber-200 hover:bg-amber-950"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="whitespace-pre-wrap text-sm leading-6 text-[#2a1c0e]">
                {selectedScroll.content}
              </div>

              {selectedScroll.codeSnippet && (
                <div className="overflow-hidden border-2 border-[#7b552c] bg-[#141923] text-emerald-100 shadow-inner">
                  <div className="flex items-center gap-1.5 border-b border-slate-700 bg-[#0d1118] px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <Code2 size={13} />
                    <span>C++ Code Walkthrough</span>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-5">
                    <code>{selectedScroll.codeSnippet}</code>
                  </pre>
                </div>
              )}

              {selectedScroll.attachmentUrl && (
                <a
                  href={selectedScroll.attachmentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 border-2 border-[#7b552c] bg-[#4c3015] px-4 py-2 text-xs font-black uppercase tracking-wider text-amber-100 shadow hover:brightness-110"
                >
                  <ExternalLink size={14} className="text-amber-300" />
                  <span>{selectedScroll.attachmentLabel || 'Open Verified Study Resource'}</span>
                </a>
              )}
            </div>

            {/* Modal Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#b59157] bg-[#e6cf9f] px-5 py-3">
              <button
                type="button"
                onClick={() => handlePrintScroll(selectedScroll)}
                className="inline-flex items-center gap-1.5 border border-[#7b552c] bg-[#f7ebd1] px-3 py-1.5 text-[11px] font-black uppercase text-[#3b250e] hover:bg-white"
              >
                <Printer size={13} />
                <span>Save / Print PDF</span>
              </button>

              <div className="flex items-center gap-2">
                {(() => {
                  const isRead = readScrollIds.has(selectedScroll.id);
                  return (
                    <button
                      type="button"
                      onClick={() => onToggleRead(selectedScroll.id, !isRead)}
                      className={`inline-flex items-center gap-1.5 border-2 px-4 py-1.5 text-[11px] font-black uppercase tracking-wider transition ${
                        isRead
                          ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'border-[#7b552c] bg-[#3d250f] text-amber-100 hover:bg-[#523214]'
                      }`}
                    >
                      {isRead ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                      <span>{isRead ? 'Marked as Read ✓' : 'Mark as Read'}</span>
                    </button>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => setSelectedScroll(null)}
                  className="border-2 border-[#7b552c] bg-[#f7ebd1] px-4 py-1.5 text-[11px] font-black uppercase text-[#3b250e] hover:bg-white"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
