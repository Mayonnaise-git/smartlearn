'use client';

import React, { useMemo, useState } from 'react';
import {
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
      pillClass: 'bg-[#7c224d] text-[#fdf2f8] border-[#f472b6]/50',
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

  const countsByType = useMemo(
    () => ({
      all: archiveFiltered.length,
      notes: archiveFiltered.filter((m) => matchesTypeFilter(m, 'notes')).length,
      videos: archiveFiltered.filter((m) => matchesTypeFilter(m, 'videos')).length,
      labs: archiveFiltered.filter((m) => matchesTypeFilter(m, 'labs')).length,
    }),
    [archiveFiltered]
  );

  const toggleArchiveFilter = (target: StudyTermPeriod | 'past') => {
    setArchiveFilter((prev) => (prev === target ? 'all' : target));
  };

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

  const segmentedTicks = 32;
  const filledTicks = Math.round((progressPct / 100) * segmentedTicks);

  return (
    <section
      aria-label="Study Hall"
      className="relative overflow-hidden border-2 border-[#7e5b31] bg-[#07150e] shadow-[0_12px_34px_rgba(0,0,0,0.68)]"
    >
      {/* Ambient pixel-world animations (smoke, lantern glow, fireflies) */}
      <style>{`
        @keyframes sh-lantern-pulse {
          0%, 100% { opacity: 0.42; transform: scale(1); }
          50% { opacity: 0.82; transform: scale(1.12); }
        }
        @keyframes sh-smoke-rise {
          0% { opacity: 0; transform: translate(0, 0) scale(0.7); }
          35% { opacity: 0.42; }
          100% { opacity: 0; transform: translate(12px, -32px) scale(1.45); }
        }
        @keyframes sh-firefly {
          0%, 100% { opacity: 0.25; transform: translate(0, 0); }
          45% { opacity: 0.95; transform: translate(7px, -9px); }
          75% { opacity: 0.55; transform: translate(-5px, -3px); }
        }
      `}</style>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* DESKTOP (md+): FULL PIXEL-ART DIORAMA STAGE WITH INTERACTIVE SIGNS */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="relative hidden md:block w-full aspect-[16/9] max-h-[610px] overflow-hidden select-none">
        {/* Crisp 16-bit Pixel-Art Background Landscape (Buildings Unobstructed!) */}
        <img
          src="/images/study-hall-scene.jpg"
          alt="Pixel-art medieval Study Hall lodge and Filter Scrolls kiosk in a night forest clearing"
          className="h-full w-full object-cover object-center"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Subtle top canopy shading for header readability & bottom fade into scrolls */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[26%] bg-gradient-to-b from-[#041009]/92 via-[#06140c]/60 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-[#07150e] via-[#07150e]/60 to-transparent" />

        {/* Animated Chimney Smoke, Lantern Glows & Forest Fireflies */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span
            className="absolute left-[20.5%] top-[13%] h-6 w-6 rounded-full bg-slate-200/35 blur-md"
            style={{ animation: 'sh-smoke-rise 4.4s ease-out infinite' }}
          />
          <span
            className="absolute left-[22%] top-[10%] h-8 w-8 rounded-full bg-slate-100/25 blur-lg"
            style={{ animation: 'sh-smoke-rise 5.2s ease-out 1.6s infinite' }}
          />
          {/* Lantern Glows */}
          <span
            className="absolute left-[5.5%] top-[24%] h-14 w-14 rounded-full bg-amber-400/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.1s ease-in-out infinite' }}
          />
          <span
            className="absolute left-[18.2%] top-[52%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 2.7s ease-in-out 0.5s infinite' }}
          />
          <span
            className="absolute left-[49.5%] top-[52%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 2.9s ease-in-out 1.1s infinite' }}
          />
          <span
            className="absolute left-[60.2%] top-[52%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.4s ease-in-out 0.3s infinite' }}
          />
          <span
            className="absolute right-[6.2%] top-[24%] h-14 w-14 rounded-full bg-amber-400/35 blur-xl"
            style={{ animation: 'sh-lantern-pulse 3.0s ease-in-out 0.8s infinite' }}
          />
          {/* Fireflies */}
          {[
            { left: '12%', top: '20%', delay: '0s', dur: '4.5s' },
            { left: '46%', top: '18%', delay: '1.2s', dur: '5.1s' },
            { left: '57%', top: '36%', delay: '0.5s', dur: '4.2s' },
            { left: '79%', top: '20%', delay: '1.9s', dur: '5.3s' },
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

        {/* ── A. TOP HEADER OVER CANOPY (NO DUPLICATE BACK BUTTON) ── */}
        <div className="absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-3 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-black uppercase tracking-[0.14em] text-emerald-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] lg:text-base">
              <BookOpen size={16} className="text-amber-300" />
              <span>STUDY HALL &bull; PREPARE BEFORE ENTERING THE REALMS</span>
            </span>
            <span className="border border-[#c99e56] bg-[#36220e]/92 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200 shadow">
              {subjectCode} - {subjectName.toUpperCase()}
            </span>
          </div>
          <p className="mx-auto mt-1 max-w-2xl text-[11px] leading-4 text-emerald-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
            Review this week&apos;s Lecture Notes, Video Guides &amp; Lab Handouts before challenging a Realm. New weekly scrolls drop automatically every Sunday at 5:00 PM.
          </p>
        </div>

        {/* ── B1. LEFT BUILDING OVERLAY: STUDY HALL ARCHIVE (LANDS DIRECTLY ON THE PIXEL-ART LODGE) ── */}
        {/* Wooden Gable Sign Label */}
        <div
          className="pointer-events-none absolute z-20 flex items-center justify-center text-center"
          style={{ left: '28.8%', top: '32.6%', width: '11.4%', height: '8%' }}
        >
          <span className="text-[9px] font-black uppercase leading-tight tracking-wider text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] lg:text-[10.5px]">
            STUDY HALL
            <br />
            ARCHIVE
          </span>
        </div>

        {/* Center Alcove Info — Positioned Above the Reading Students (Zero Overlap on Students!) */}
        <div
          className="absolute z-20 flex flex-col items-center justify-center px-2 text-center"
          style={{ left: '20.5%', top: '45.2%', width: '29.5%', height: '16%' }}
        >
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-[9.5px] font-black uppercase tracking-wider text-amber-200 drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)] lg:text-[10.5px]">
            <span>TERM ARCHIVE - WEEK-BY-WEEK</span>
            <button
              type="button"
              onClick={() => setArchiveFilter('all')}
              title="Show all unlocked weeks"
              className="text-emerald-200 hover:text-amber-300"
            >
              [ {totalUnlocked} UNLOCKED ]
            </button>
          </div>
          <p className="mt-0.5 text-xs font-black text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)] lg:text-[13px]">
            Prelims &bull; Midterms &bull; Finals
          </p>
          <p className="mt-0.5 max-w-[235px] text-[9px] leading-tight text-amber-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)] lg:text-[9.5px]">
            Review past weeks anytime without spoilers from future locked Realms.
          </p>
        </div>

        {/* Wooden Step Buttons Flanking the Stone Staircase */}
        <div
          className="absolute z-20 flex items-center justify-end gap-1.5"
          style={{ left: '11%', top: '73.5%', width: '20.5%' }}
        >
          {(
            [
              { id: 'prelim', label: 'PRELIMS' },
              { id: 'midterm', label: 'MIDTERMS' },
            ] as const
          ).map((btn) => {
            const active = archiveFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => toggleArchiveFilter(btn.id)}
                className={`border-2 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#1a0f06] transition lg:text-[10px] ${
                  active
                    ? 'border-amber-300 bg-gradient-to-b from-amber-400 to-amber-500 text-[#261404]'
                    : 'border-[#b3894c] bg-gradient-to-b from-[#694624] to-[#432b14] text-amber-100 hover:border-amber-300 hover:brightness-110'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        <div
          className="absolute z-20 flex items-center justify-start gap-1.5"
          style={{ left: '43.2%', top: '73.5%', width: '21%' }}
        >
          {(
            [
              { id: 'finals', label: 'FINALS' },
              { id: 'past', label: 'PAST ARCHIVE' },
            ] as const
          ).map((btn) => {
            const active = archiveFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => toggleArchiveFilter(btn.id)}
                className={`border-2 px-2.5 py-1 text-[9px] font-black uppercase tracking-wider shadow-[0_2px_0_#1a0f06] transition lg:text-[10px] ${
                  active
                    ? 'border-amber-300 bg-gradient-to-b from-amber-400 to-amber-500 text-[#261404]'
                    : 'border-[#b3894c] bg-gradient-to-b from-[#694624] to-[#432b14] text-amber-100 hover:border-amber-300 hover:brightness-110'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>

        {/* ── B2. RIGHT BUILDING OVERLAY: FILTER SCROLLS KIOSK (LANDS DIRECTLY ON HANGING SIGN & COUNTER) ── */}
        {/* Hanging Chain Sign Label */}
        <div
          className="pointer-events-none absolute z-20 flex items-center justify-center text-center"
          style={{ left: '67.2%', top: '51.4%', width: '11.4%', height: '6.8%' }}
        >
          <span className="text-[9px] font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] lg:text-[10.5px]">
            FILTER SCROLLS
          </span>
        </div>

        {/* 2x2 Category Buttons Seated Cleanly Inside the Kiosk Counter */}
        <div
          className="absolute z-20 flex flex-col items-center gap-1.5"
          style={{ left: '63.8%', top: '60.2%', width: '17.4%' }}
        >
          <div className="grid w-full grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`flex items-center justify-center gap-1 rounded-[3px] border-2 px-1.5 py-1 text-[9px] font-black uppercase tracking-wide shadow-[0_2px_0_#1a0f06] transition lg:text-[9.5px] ${
                typeFilter === 'all'
                  ? 'border-amber-300 bg-gradient-to-b from-[#9c6925] to-[#633f11] text-amber-50 ring-1 ring-amber-300/80'
                  : 'border-[#8f6938] bg-[#362311]/95 text-amber-200 hover:border-amber-300'
              }`}
            >
              <ScrollText size={11} className="shrink-0 text-amber-300" />
              <span className="truncate">ALL ({countsByType.all})</span>
            </button>

            <button
              type="button"
              onClick={() => setTypeFilter('notes')}
              className={`flex items-center justify-center gap-1 rounded-[3px] border-2 px-1.5 py-1 text-[9px] font-black uppercase tracking-wide shadow-[0_2px_0_#0b1a2e] transition lg:text-[9.5px] ${
                typeFilter === 'notes'
                  ? 'border-sky-300 bg-gradient-to-b from-[#2c70ba] to-[#1a477c] text-white ring-1 ring-sky-300/80'
                  : 'border-[#386da8] bg-[#18395e]/95 text-sky-100 hover:border-sky-300'
              }`}
            >
              <BookOpen size={11} className="shrink-0" />
              <span className="truncate">NOTES</span>
            </button>

            <button
              type="button"
              onClick={() => setTypeFilter('videos')}
              className={`flex items-center justify-center gap-1 rounded-[3px] border-2 px-1.5 py-1 text-[9px] font-black uppercase tracking-wide shadow-[0_2px_0_#08241b] transition lg:text-[9.5px] ${
                typeFilter === 'videos'
                  ? 'border-emerald-300 bg-gradient-to-b from-[#218568] to-[#125744] text-white ring-1 ring-emerald-300/80'
                  : 'border-[#27705b] bg-[#124536]/95 text-emerald-100 hover:border-emerald-300'
              }`}
            >
              <PlaySquare size={11} className="shrink-0" />
              <span className="truncate">VIDEOS</span>
            </button>

            <button
              type="button"
              onClick={() => setTypeFilter('labs')}
              className={`flex items-center justify-center gap-1 rounded-[3px] border-2 px-1.5 py-1 text-[9px] font-black uppercase tracking-wide shadow-[0_2px_0_#2b0a19] transition lg:text-[9.5px] ${
                typeFilter === 'labs'
                  ? 'border-rose-300 bg-gradient-to-b from-[#9e2c5f] to-[#68193d] text-white ring-1 ring-rose-300/80'
                  : 'border-[#842e56] bg-[#521833]/95 text-rose-100 hover:border-rose-300'
              }`}
            >
              <FlaskConical size={11} className="shrink-0" />
              <span className="truncate">LABS</span>
            </button>
          </div>

          <div className="w-full rounded-[2px] border border-[#b58c4d] bg-[#f2e2be] px-2 py-0.5 text-center text-[9px] font-bold text-[#3b250e] shadow-inner">
            {typeFilter === 'all' && archiveFilter === 'all'
              ? 'Filter study materials'
              : `Showing ${displayedMaterials.length} scroll${displayedMaterials.length === 1 ? '' : 's'}`}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MOBILE (< md): RESPONSIVE PIXEL-ART HEADER + STACKED CONTROLS      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="md:hidden">
        <div className="relative h-44 w-full overflow-hidden">
          <img
            src="/images/study-hall-scene.jpg"
            alt="Study Hall medieval lodge"
            className="h-full w-full object-cover object-center"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#041009]/85 via-[#07150e]/45 to-[#07150e]" />
          <div className="absolute inset-x-0 top-0 p-3 text-center">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-emerald-200">
                <BookOpen size={14} className="text-amber-300" />
                <span>STUDY HALL</span>
              </span>
              <span className="border border-[#c99e56] bg-[#36220e]/90 px-2 py-0.5 text-[9px] font-black uppercase text-amber-200">
                {subjectCode} · W{activeWeek}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-emerald-100/85">
              Review Week {activeWeek} Lecture Notes, Video Guides &amp; Lab Handouts before entering the Realms.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 px-3 pb-3">
          <div className="flex flex-wrap justify-center gap-1.5">
            {(
              [
                { id: 'all', label: `ALL (${totalUnlocked})` },
                { id: 'prelim', label: 'PRELIMS' },
                { id: 'midterm', label: 'MIDTERMS' },
                { id: 'finals', label: 'FINALS' },
                { id: 'past', label: 'PAST' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setArchiveFilter(btn.id)}
                className={`border px-2.5 py-1 text-[10px] font-black uppercase ${
                  archiveFilter === btn.id
                    ? 'border-amber-300 bg-amber-400 text-[#261404]'
                    : 'border-[#9a7241] bg-[#3d2712] text-amber-100'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'all', label: `ALL (${countsByType.all})` },
                { id: 'notes', label: 'NOTES' },
                { id: 'videos', label: 'VIDEOS' },
                { id: 'labs', label: 'LABS' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setTypeFilter(btn.id)}
                className={`border px-2 py-1.5 text-[10px] font-black uppercase ${
                  typeFilter === btn.id
                    ? 'border-amber-300 bg-amber-500 text-amber-950'
                    : 'border-emerald-800 bg-[#0d2218] text-emerald-100'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* C. FOREGROUND UNROLLED PARCHMENT SCROLL CARDS                      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="relative z-20 space-y-4 px-4 pb-4 md:-mt-16 md:px-6 md:pb-5">
        {displayedMaterials.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-3">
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
                  className="group relative flex flex-col px-2.5 text-left transition duration-200 hover:-translate-y-1 focus:outline-none"
                >
                  {/* Top Rolled Parchment Cylinder + Protruding Carved Wooden Scroll Handles */}
                  <div className="relative z-20 -mx-2.5 flex items-center">
                    <span className="h-3.5 w-2 shrink-0 rounded-l-full border-2 border-r-0 border-[#3d210b] bg-gradient-to-b from-[#9c632e] via-[#704017] to-[#42230a]" />
                    <span className="h-5 w-2.5 shrink-0 rounded-sm border-2 border-[#3d210b] bg-gradient-to-b from-[#b97b3b] via-[#854e1d] to-[#4e2a0c] shadow" />
                    <div className="relative h-6 flex-1 rounded-[4px] border-2 border-[#4d2f14] bg-gradient-to-b from-[#faf0d7] via-[#ebd7ab] to-[#bf9a60] shadow-[inset_0_2px_0_rgba(255,255,255,0.65),0_4px_6px_rgba(0,0,0,0.45)]">
                      <div className="absolute inset-x-1 bottom-0.5 h-[3px] rounded-full bg-[#8c6433]/55" />
                    </div>
                    <span className="h-5 w-2.5 shrink-0 rounded-sm border-2 border-[#3d210b] bg-gradient-to-b from-[#b97b3b] via-[#854e1d] to-[#4e2a0c] shadow" />
                    <span className="h-3.5 w-2 shrink-0 rounded-r-full border-2 border-l-0 border-[#3d210b] bg-gradient-to-b from-[#9c632e] via-[#704017] to-[#42230a]" />
                  </div>

                  {/* Aged Parchment Sheet Body (Inset Slightly Under the Wider Rolled Ends) */}
                  <div className="relative -my-1 flex flex-1 flex-col justify-between border-x-[3px] border-[#593818] bg-gradient-to-b from-[#f3e2bc] via-[#f7ebd0] to-[#e4ca96] px-4 py-4 text-[#2a1c0e] shadow-[inset_0_10px_12px_-8px_rgba(74,44,14,0.45),inset_0_-10px_12px_-8px_rgba(74,44,14,0.45),0_12px_24px_rgba(0,0,0,0.58)]">
                    {/* Fluttering Golden Bookmark Ribbon on Upper-Right Edge */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 18 42"
                      className="pointer-events-none absolute -right-[13px] top-5 h-11 w-4 drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]"
                    >
                      <path
                        d="M0 2 C8 6, 14 14, 15 38 L8 31 L2 39 C3 22, 1 12, 0 2 Z"
                        fill="#d99a26"
                        stroke="#5c360b"
                        strokeWidth="1.5"
                      />
                    </svg>

                    <div>
                      {/* Top Row: Category Badge + Status + Duration */}
                      <div className="flex flex-wrap items-start justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-[3px] border px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider shadow-sm ${cat.pillClass}`}
                        >
                          <CatIcon size={11} />
                          <span>{cat.label}</span>
                        </span>

                        <div className="flex flex-col items-end gap-0.5 text-[9px] font-extrabold">
                          <span
                            className={`rounded-[3px] border px-1.5 py-0.5 uppercase ${
                              isRead
                                ? 'border-emerald-700/60 bg-emerald-100 text-emerald-900'
                                : 'border-[#b4833e] bg-[#fbf1d6] text-[#7c4209]'
                            }`}
                          >
                            {isRead ? 'READ ✓' : `W${week} · UNREAD`}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#6b4f2e]">
                            <Clock size={10} />
                            {estMin} min
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="mt-2.5 text-[14.5px] font-black leading-snug text-[#221509] group-hover:text-[#7c3a04]">
                        {numPrefix}. {item.title}
                      </h4>

                      {/* Short Description */}
                      <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-[#4a3620]">
                        {cleanSummary}
                      </p>
                    </div>

                    {/* Centered Click Prompt */}
                    <div className="mt-3 pt-1 text-center text-[10.5px]">
                      <span className="italic text-[#6b5030] group-hover:text-[#231407]">
                        ( Click scroll to open )
                      </span>
                    </div>
                  </div>

                  {/* Bottom Rolled Parchment Cylinder + Protruding Carved Wooden Scroll Handles */}
                  <div className="relative z-20 -mx-2.5 flex items-center">
                    <span className="h-3.5 w-2 shrink-0 rounded-l-full border-2 border-r-0 border-[#3d210b] bg-gradient-to-b from-[#9c632e] via-[#704017] to-[#42230a]" />
                    <span className="h-5 w-2.5 shrink-0 rounded-sm border-2 border-[#3d210b] bg-gradient-to-b from-[#b97b3b] via-[#854e1d] to-[#4e2a0c] shadow" />
                    <div className="relative h-6 flex-1 rounded-[4px] border-2 border-[#4d2f14] bg-gradient-to-b from-[#f5e6c5] via-[#dfc490] to-[#a98147] shadow-[inset_0_2px_0_rgba(255,255,255,0.5),0_5px_10px_rgba(0,0,0,0.55)]">
                      <div className="absolute inset-x-1 top-0.5 h-[3px] rounded-full bg-[#8c6433]/45" />
                    </div>
                    <span className="h-5 w-2.5 shrink-0 rounded-sm border-2 border-[#3d210b] bg-gradient-to-b from-[#b97b3b] via-[#854e1d] to-[#4e2a0c] shadow" />
                    <span className="h-3.5 w-2 shrink-0 rounded-r-full border-2 border-l-0 border-[#3d210b] bg-gradient-to-b from-[#9c632e] via-[#704017] to-[#42230a]" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="border-2 border-[#a8844c] bg-gradient-to-b from-[#f5e7c6] to-[#e4cb98] p-5 text-center text-[#2d1f11] shadow-xl">
            <Sparkles className="mx-auto text-amber-700" size={22} />
            <h4 className="mt-1.5 text-xs font-black uppercase tracking-wider">
              No Study Scrolls Unlocked for This Filter Yet
            </h4>
            <p className="mx-auto mt-1 max-w-lg text-[11px] leading-4 text-[#4e3922]">
              Future weeks and locked Realms stay hidden until their Sunday 5:00 PM drop (unless your professor releases an Advance Study scroll) so you can stay focused on Week {activeWeek}.
            </p>
            <button
              type="button"
              onClick={() => {
                setArchiveFilter('all');
                setTypeFilter('all');
              }}
              className="mt-2.5 border-2 border-[#7b552c] bg-[#4a2e14] px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-100 hover:brightness-110"
            >
              Show All Unlocked Scrolls ({totalUnlocked})
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* D. BOTTOM MEDIEVAL STUDY PROGRESS STATUS BAR                       */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="border-2 border-[#b78d4a] bg-[#0c1724]/95 px-4 py-2.5 shadow-[0_6px_0_#050a10]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-2 text-amber-100">
              <BookOpen size={14} className="text-amber-300" />
              <span>
                MY STUDY PROGRESS: {readCount} / {totalUnlocked} READ
              </span>
            </span>
            <span className="text-amber-300">
              {unreadRemaining > 0
                ? `${unreadRemaining} UNREAD SCROLL${unreadRemaining === 1 ? '' : 'S'} REMAINING · Next Auto-Drop: Sun 5:00 PM`
                : 'ALL UNLOCKED SCROLLS READ ✓ · Next Auto-Drop: Sun 5:00 PM'}
            </span>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Medieval RPG Progress Bar */}
            <div className="flex min-w-[220px] flex-1 items-center gap-2.5">
              <div className="grid h-3.5 flex-1 grid-cols-[repeat(32,minmax(0,1fr))] gap-[2px] rounded-sm border border-[#8e6d39] bg-[#132234] p-[2px]">
                {Array.from({ length: segmentedTicks }).map((_, i) => (
                  <span
                    key={i}
                    className={`h-full rounded-[1px] transition-colors ${
                      i < filledTicks
                        ? 'bg-gradient-to-b from-emerald-300 to-emerald-500'
                        : 'bg-[#1e3147]'
                    }`}
                  />
                ))}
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

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PARCHMENT SCROLL READER (OPENS WHEN ANY SCROLL IS CLICKED)         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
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
            {/* Reader Header */}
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

            {/* Reader Body */}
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

            {/* Reader Footer */}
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
    </section>
  );
}
