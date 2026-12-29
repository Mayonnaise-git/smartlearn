'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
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
  inferStudyTermFromWeek,
  resolveScrollWeek,
} from '@/lib/study-scrolls';
import { StudyHallProfessors } from './StudyHallProfessors';

type TermFilter = 'latest' | StudyTermPeriod;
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
  const [termFilter, setTermFilter] = useState<TermFilter>('latest');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [archiveModalTerm, setArchiveModalTerm] = useState<'all' | StudyTermPeriod>('all');
  const [archiveModalType, setArchiveModalType] = useState<TypeFilter>('all');
  const [selectedScroll, setSelectedScroll] = useState<StudyScrollMaterial | null>(null);

  // All published, non-held scrolls across Prelims, Midterms, and Finals (all 45 CP1 scrolls + professor scrolls),
  // sorted chronologically (Week 1 -> Week 16, Notes -> Videos -> Labs).
  const allAvailableMaterials = useMemo(
    () =>
      materials
        .filter((m) => m.isPublished && !m.isHeld)
        .sort((a, b) => {
          const wA = resolveScrollWeek(a);
          const wB = resolveScrollWeek(b);
          if (wA !== wB) return wA - wB;
          const order: Record<string, number> = { notes: 0, slides: 1, video: 2, link: 3, handout: 4 };
          return (order[a.materialType] ?? 5) - (order[b.materialType] ?? 5);
        }),
    [materials]
  );

  // Latest week to showcase on the main Study Hall grid by default (literally the newest/highest week, e.g. Week 16)
  const latestWeek = useMemo(() => {
    if (allAvailableMaterials.length === 0) return activeWeek;
    return allAvailableMaterials.reduce(
      (maxWeek, item) => Math.max(maxWeek, resolveScrollWeek(item)),
      1
    );
  }, [allAvailableMaterials, activeWeek]);

  // Materials matching the main grid filter (Latest week by default, or Prelims / Midterms / Finals)
  const termFiltered = useMemo(() => {
    return allAvailableMaterials.filter((item) => {
      const week = resolveScrollWeek(item);
      if (termFilter === 'latest') return week === latestWeek;
      return inferStudyTermFromWeek(week) === termFilter;
    });
  }, [allAvailableMaterials, termFilter, latestWeek]);

  // Final materials displayed on the main parchment scroll grid after applying Filter Scrolls kiosk
  const displayedMaterials = useMemo(
    () => termFiltered.filter((m) => matchesTypeFilter(m, typeFilter)),
    [termFiltered, typeFilter]
  );

  const totalScrolls = allAvailableMaterials.length;
  const readCount = useMemo(
    () => allAvailableMaterials.filter((m) => readScrollIds.has(m.id)).length,
    [allAvailableMaterials, readScrollIds]
  );
  const unreadRemaining = Math.max(0, totalScrolls - readCount);
  const progressPct = totalScrolls > 0 ? Math.round((readCount / totalScrolls) * 100) : 0;

  const countsByType = useMemo(
    () => ({
      all: termFiltered.length,
      notes: termFiltered.filter((m) => matchesTypeFilter(m, 'notes')).length,
      videos: termFiltered.filter((m) => matchesTypeFilter(m, 'videos')).length,
      labs: termFiltered.filter((m) => matchesTypeFilter(m, 'labs')).length,
    }),
    [termFiltered]
  );

  const countsByTerm = useMemo(
    () => ({
      all: allAvailableMaterials.length,
      prelim: allAvailableMaterials.filter((m) => inferStudyTermFromWeek(resolveScrollWeek(m)) === 'prelim').length,
      midterm: allAvailableMaterials.filter((m) => inferStudyTermFromWeek(resolveScrollWeek(m)) === 'midterm').length,
      finals: allAvailableMaterials.filter((m) => inferStudyTermFromWeek(resolveScrollWeek(m)) === 'finals').length,
    }),
    [allAvailableMaterials]
  );

  // Archive modal grouped scrolls by week
  const archiveGroupedByWeek = useMemo(() => {
    const filtered = allAvailableMaterials.filter((item) => {
      const week = resolveScrollWeek(item);
      if (archiveModalTerm !== 'all' && inferStudyTermFromWeek(week) !== archiveModalTerm) {
        return false;
      }
      return matchesTypeFilter(item, archiveModalType);
    });
    const map = new Map<number, StudyScrollMaterial[]>();
    for (const item of filtered) {
      const w = resolveScrollWeek(item);
      const list = map.get(w) ?? [];
      list.push(item);
      map.set(w, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [allAvailableMaterials, archiveModalTerm, archiveModalType]);

  const toggleTermFilter = (target: StudyTermPeriod) => {
    setTermFilter((prev) => (prev === target ? 'latest' : target));
  };

  const handleSelectTypeFilter = (target: TypeFilter) => {
    setTypeFilter(target);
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
      className="relative w-full overflow-hidden border-2 border-[#7e5b31] bg-[#07150e] shadow-[0_12px_34px_rgba(0,0,0,0.68)]"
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
      {/* DESKTOP (md+): FULL-WIDTH CRISP PIXEL-ART FOREST + COMPACT HOUSES  */}
      {/* Razor-sharp left/right forest clearings + 5 lively professors!     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="relative hidden md:block w-full md:h-[310px] lg:h-[336px] overflow-hidden select-none bg-[#06150d]">
        {/* Seamless 3-Piece Crisp Pixel-Art Backdrop (Zero Blur!) */}
        <div className="flex h-full w-full items-stretch justify-center">
          {/* Left Crisp Pixel-Art Forest Clearing */}
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <img
              src="/images/study-hall-side-left.jpg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-right"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          {/* Centered Front-Facing Buildings Diorama (Squeezed Vertically for 100%-Zoom Fit) */}
          <div className="relative h-full shrink-0 aspect-[1344/580] max-w-full">
            {/* Crisp 16-bit Pixel-Art Front-Facing Buildings */}
            <img
              src="/images/study-hall-scene.jpg"
              alt="Pixel-art medieval Study Hall lodge and Filter Scrolls kiosk in a night forest clearing"
              className="h-full w-full object-fill"
              style={{ imageRendering: 'pixelated' }}
            />

          {/* Animated Chimney Smoke, Lantern Glows & Forest Fireflies */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <span
              className="absolute left-[15.5%] top-[16%] h-6 w-6 rounded-full bg-slate-200/35 blur-md"
              style={{ animation: 'sh-smoke-rise 4.4s ease-out infinite' }}
            />
            <span
              className="absolute left-[18%] top-[12%] h-8 w-8 rounded-full bg-slate-100/25 blur-lg"
              style={{ animation: 'sh-smoke-rise 5.2s ease-out 1.6s infinite' }}
            />
            {/* Lantern Glows */}
            <span
              className="absolute left-[4.2%] top-[61%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
              style={{ animation: 'sh-lantern-pulse 2.8s ease-in-out 0.4s infinite' }}
            />
            <span
              className="absolute left-[52.8%] top-[61%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
              style={{ animation: 'sh-lantern-pulse 3.1s ease-in-out 0.9s infinite' }}
            />
            <span
              className="absolute left-[58.5%] top-[66%] h-12 w-12 rounded-full bg-amber-300/35 blur-xl"
              style={{ animation: 'sh-lantern-pulse 3.3s ease-in-out 0.2s infinite' }}
            />
            <span
              className="absolute right-[7.2%] top-[22%] h-14 w-14 rounded-full bg-amber-400/35 blur-xl"
              style={{ animation: 'sh-lantern-pulse 3.0s ease-in-out 0.7s infinite' }}
            />
            {/* Fireflies */}
            {[
              { left: '10%', top: '22%', delay: '0s', dur: '4.5s' },
              { left: '38%', top: '16%', delay: '1.2s', dur: '5.1s' },
              { left: '57%', top: '34%', delay: '0.5s', dur: '4.2s' },
              { left: '78%', top: '20%', delay: '1.9s', dur: '5.3s' },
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

          {/* ── B1. LEFT BUILDING OVERLAY: STUDY HALL ARCHIVE (FRONT-FACING LODGE) ── */}
          {/* Clickable Wooden Gable Sign — Opens the Full Study Hall Archive List */}
          <button
            type="button"
            onClick={() => setIsArchiveOpen(true)}
            title={`Open Study Hall Archive (${totalScrolls} scrolls)`}
            className="group absolute z-40 flex cursor-pointer items-center justify-center rounded-[2px] border border-transparent text-center transition hover:scale-[1.04] hover:border-amber-300/80 hover:bg-amber-400/15 hover:shadow-[0_0_12px_rgba(251,191,36,0.5)] focus:outline-none"
            style={{ left: '24.0%', top: '46.6%', width: '13.4%', height: '8.8%' }}
          >
            <span className="text-[8.5px] font-black uppercase leading-[1.08] tracking-wider text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] group-hover:text-amber-200 lg:text-[9.5px]">
              STUDY HALL
              <br />
              ARCHIVE
            </span>
          </button>

          {/* Wide Open Center Hall Info (Between the Two Reading Students — Zero Overlap!) */}
          <div
            className="absolute z-40 flex flex-col items-center justify-center px-1 text-center"
            style={{ left: '20.4%', top: '59.2%', width: '20.8%', height: '22.5%' }}
          >
            <div className="flex flex-col items-center justify-center leading-tight text-[7px] font-black uppercase tracking-wider text-amber-200 drop-shadow-[0_2px_4px_rgba(0,0,0,1)] lg:text-[8px]">
              <span className="whitespace-nowrap">TERM ARCHIVE - WEEK-BY-WEEK</span>
              <button
                type="button"
                onClick={() => setIsArchiveOpen(true)}
                title="Open complete Study Hall Archive"
                className="mt-0.5 cursor-pointer text-emerald-200 underline decoration-emerald-400/60 underline-offset-2 hover:text-amber-300"
              >
                [ {totalScrolls} SCROLLS · OPEN ARCHIVE ]
              </button>
            </div>
            <p className="mt-1 whitespace-nowrap text-[9.5px] font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,1)] lg:text-[10.5px]">
              Prelims &bull; Midterms &bull; Finals
            </p>
            <p className="mt-0.5 text-[7px] leading-[1.2] text-amber-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,1)] lg:text-[7.5px]">
              Click the Study Hall Archive sign above to browse all weeks, or pick a term below.
            </p>
          </div>

          {/* Wooden Step Buttons Seated Together Beside Each Other at the Lodge Entrance */}
          <div
            className="absolute z-40 flex items-center justify-center gap-1.5"
            style={{ left: '13.0%', top: '86.0%', width: '35.6%' }}
          >
            {(
              [
                { id: 'prelim', label: 'PRELIMS' },
                { id: 'midterm', label: 'MIDTERMS' },
                { id: 'finals', label: 'FINALS' },
              ] as const
            ).map((btn) => {
              const active = termFilter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => toggleTermFilter(btn.id)}
                  className={`cursor-pointer whitespace-nowrap border-2 px-2 py-0.5 text-[7.5px] font-black uppercase tracking-wider shadow-[0_2px_0_#1a0f06] transition lg:px-2.5 lg:text-[8px] ${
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

          {/* ── B2. RIGHT BUILDING OVERLAY: FILTER SCROLLS KIOSK (FRONT-FACING SHOP) ── */}
          {/* Hanging Chain Sign Label on the Terracotta Roof */}
          <div
            className="pointer-events-none absolute z-20 flex items-center justify-center text-center"
            style={{ left: '66.0%', top: '49.1%', width: '12.6%', height: '8.4%' }}
          >
            <span className="text-[8.5px] font-black uppercase tracking-wider text-amber-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] lg:text-[9.5px]">
              FILTER SCROLLS
            </span>
          </div>

          {/* 2x2 Category Buttons Seated Cleanly Inside the Dark Recessed Display Panel */}
          <div
            className="absolute z-40 grid grid-cols-2 gap-1"
            style={{ left: '64.6%', top: '67.4%', width: '16.0%' }}
          >
            <button
              type="button"
              onClick={() => handleSelectTypeFilter('all')}
              className={`cursor-pointer flex items-center justify-center gap-0.5 rounded-[3px] border-2 px-1 py-[3px] text-[7px] font-black uppercase tracking-tight shadow-[0_2px_0_#1a0f06] transition lg:text-[8px] ${
                typeFilter === 'all'
                  ? 'border-amber-300 bg-gradient-to-b from-[#9c6925] to-[#633f11] text-amber-50 ring-1 ring-amber-300/80'
                  : 'border-[#8f6938] bg-[#362311]/95 text-amber-200 hover:border-amber-300'
              }`}
            >
              <ScrollText size={8} className="shrink-0 text-amber-300" />
              <span className="whitespace-nowrap">ALL ({countsByType.all})</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTypeFilter('notes')}
              className={`cursor-pointer flex items-center justify-center gap-0.5 rounded-[3px] border-2 px-1 py-[3px] text-[7px] font-black uppercase tracking-tight shadow-[0_2px_0_#0b1a2e] transition lg:text-[8px] ${
                typeFilter === 'notes'
                  ? 'border-sky-300 bg-gradient-to-b from-[#2c70ba] to-[#1a477c] text-white ring-1 ring-sky-300/80'
                  : 'border-[#386da8] bg-[#18395e]/95 text-sky-100 hover:border-sky-300'
              }`}
            >
              <BookOpen size={8} className="shrink-0" />
              <span className="whitespace-nowrap">NOTES</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTypeFilter('videos')}
              className={`cursor-pointer flex items-center justify-center gap-0.5 rounded-[3px] border-2 px-1 py-[3px] text-[7px] font-black uppercase tracking-tight shadow-[0_2px_0_#08241b] transition lg:text-[8px] ${
                typeFilter === 'videos'
                  ? 'border-emerald-300 bg-gradient-to-b from-[#218568] to-[#125744] text-white ring-1 ring-emerald-300/80'
                  : 'border-[#27705b] bg-[#124536]/95 text-emerald-100 hover:border-emerald-300'
              }`}
            >
              <PlaySquare size={8} className="shrink-0" />
              <span className="whitespace-nowrap">VIDEOS</span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectTypeFilter('labs')}
              className={`cursor-pointer flex items-center justify-center gap-0.5 rounded-[3px] border-2 px-1 py-[3px] text-[7px] font-black uppercase tracking-tight shadow-[0_2px_0_#2b0a19] transition lg:text-[8px] ${
                typeFilter === 'labs'
                  ? 'border-rose-300 bg-gradient-to-b from-[#9e2c5f] to-[#68193d] text-white ring-1 ring-rose-300/80'
                  : 'border-[#842e56] bg-[#521833]/95 text-rose-100 hover:border-rose-300'
              }`}
            >
              <FlaskConical size={8} className="shrink-0" />
              <span className="whitespace-nowrap">LABS</span>
            </button>
          </div>

          {/* Parchment Plaque on the Kiosk Counter */}
          <div
            className="pointer-events-none absolute z-20 flex items-center justify-center"
            style={{ left: '64.6%', top: '86.2%', width: '16.0%' }}
          >
            <div className="w-full rounded-[2px] border border-[#b58c4d] bg-[#f2e2be] px-1.5 py-0.5 text-center text-[7.5px] font-bold text-[#3b250e] shadow-inner lg:text-[8px]">
              {termFilter === 'latest' && typeFilter === 'all'
                ? `Latest · Week ${latestWeek} (${displayedMaterials.length})`
                : `Showing ${displayedMaterials.length} scroll${displayedMaterials.length === 1 ? '' : 's'}`}
            </div>
          </div>
          </div>

          {/* Right Crisp Pixel-Art Forest Clearing */}
          <div className="relative min-w-0 flex-1 overflow-hidden">
            <img
              src="/images/study-hall-side-right.jpg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-left"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>

        {/* Ambient Forest Fireflies in Left & Right Side Clearings */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {[
            { left: '4%', top: '34%', delay: '0.2s', dur: '4.6s' },
            { left: '9%', top: '62%', delay: '1.5s', dur: '5.2s' },
            { left: '14%', top: '48%', delay: '0.8s', dur: '4.3s' },
            { left: '86%', top: '42%', delay: '1.1s', dur: '4.9s' },
            { left: '91%', top: '64%', delay: '0.4s', dur: '5.0s' },
            { left: '95%', top: '36%', delay: '1.8s', dur: '4.4s' },
          ].map((f, idx) => (
            <span
              key={`side-firefly-${idx}`}
              className="absolute h-1.5 w-1.5 rounded-full bg-amber-200/90 shadow-[0_0_8px_2px_rgba(253,224,71,0.75)]"
              style={{
                left: f.left,
                top: f.top,
                animation: `sh-firefly ${f.dur} ease-in-out ${f.delay} infinite`,
              }}
            />
          ))}
        </div>

        {/* Full-Width Top Canopy Shading & Smooth Bottom Mossy Fade */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[28%] bg-gradient-to-b from-[#041009]/90 via-[#06140c]/55 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[10%] bg-gradient-to-t from-[#0b1f14] via-[#0b1f14]/40 to-transparent" />

        {/* ── 5 LIVELY CHIBI PROFESSORS PATROLLING & ANIMATING AROUND THE STUDY HALL ── */}
        <StudyHallProfessors />

        {/* ── A. TOP HEADER OVER CANOPY (FULL WIDTH, NO DUPLICATE BACK BUTTON) ── */}
        <div className="absolute inset-x-0 top-0 z-30 flex flex-col items-center px-4 pt-1.5 text-center">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.12em] text-emerald-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] lg:text-sm">
              <BookOpen size={14} className="text-amber-300" />
              <span>STUDY HALL &bull; PREPARE BEFORE ENTERING THE REALMS</span>
            </span>
            <span className="border border-[#c99e56] bg-[#36220e]/92 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-amber-200 shadow">
              {subjectCode} - {subjectName.toUpperCase()}
            </span>
          </div>
          <p className="mx-auto mt-0.5 max-w-4xl text-[10px] leading-3.5 text-emerald-100/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
            Review this week&apos;s Lecture Notes, Video Guides &amp; Lab Handouts before challenging a Realm. New weekly scrolls drop automatically every Sunday at 5:00 PM.
          </p>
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
                {subjectCode} · W{latestWeek}
              </span>
            </div>
            <p className="mt-1 text-[10px] leading-4 text-emerald-100/85">
              Review Week {latestWeek} Lecture Notes, Video Guides &amp; Lab Handouts before entering the Realms.
            </p>
          </div>
        </div>

        <div className="space-y-2.5 px-3 pb-3">
          {/* Mobile Clickable Study Hall Archive Button */}
          <button
            type="button"
            onClick={() => setIsArchiveOpen(true)}
            className="flex w-full items-center justify-center gap-2 border-2 border-[#c99e56] bg-gradient-to-b from-[#694624] to-[#432b14] px-3 py-2 text-[11px] font-black uppercase tracking-wider text-amber-100 shadow-[0_2px_0_#1a0f06] active:translate-y-px"
          >
            <Archive size={14} className="text-amber-300" />
            <span>STUDY HALL ARCHIVE ({totalScrolls} SCROLLS)</span>
          </button>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'latest', label: `LATEST W${latestWeek}` },
                { id: 'prelim', label: 'PRELIMS' },
                { id: 'midterm', label: 'MIDTERMS' },
                { id: 'finals', label: 'FINALS' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setTermFilter(btn.id)}
                className={`border px-2 py-1.5 text-[10px] font-black uppercase ${
                  termFilter === btn.id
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
                onClick={() => handleSelectTypeFilter(btn.id)}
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
      {/* C. FOREGROUND PIXEL-ART PARCHMENT SCROLL CARDS                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      <div className="relative z-20 space-y-2 bg-gradient-to-b from-[#0b1f14] via-[#091a11] to-[#06120c] px-3 pb-2.5 pt-2 md:px-5 md:pb-3 md:pt-1.5">
        {displayedMaterials.length > 0 ? (
          <div className="mx-auto grid max-w-[1040px] gap-3 md:grid-cols-3">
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
                  className="group relative min-h-[195px] aspect-[1054/674] w-full text-left transition duration-200 hover:-translate-y-1 focus:outline-none md:min-h-0 md:aspect-auto md:h-[180px] lg:h-[192px]"
                >
                  {/* Authentic Transparent 16-bit Pixel-Art Parchment Scroll Frame */}
                  <img
                    src="/images/study-scroll-frame.webp"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
                    style={{ imageRendering: 'pixelated' }}
                  />

                  {/* Dynamic Study Material Content Seated Inside the Cream Parchment Area */}
                  <div className="relative z-10 flex h-full w-full flex-col justify-between px-[14.5%] pb-[20.5%] pt-[16.5%] text-[#26180b]">
                    <div>
                      {/* Top Row: Category Badge + Status + Duration */}
                      <div className="flex items-start justify-between gap-1">
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider shadow-sm lg:text-[7.5px] ${cat.pillClass}`}
                        >
                          <CatIcon size={8} />
                          <span>{cat.label}</span>
                        </span>

                        <div className="flex flex-col items-end gap-0.5 text-[7px] font-extrabold leading-none">
                          <span
                            className={`rounded-[2px] border px-1 py-0.5 uppercase ${
                              isRead
                                ? 'border-emerald-700/60 bg-emerald-100 text-emerald-900'
                                : 'border-[#b4833e] bg-[#fbf1d6] text-[#7c4209]'
                            }`}
                          >
                            {isRead ? 'READ ✓' : `W${week} · UNREAD`}
                          </span>
                          <span className="inline-flex items-center gap-0.5 pt-0.5 text-[#6b4f2e]">
                            <Clock size={7.5} />
                            {estMin} min
                          </span>
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="mt-1 line-clamp-2 text-[10.5px] font-black leading-[13px] text-[#221509] group-hover:text-[#7c3a04] lg:text-[11px] lg:leading-[13.5px]">
                        {numPrefix}. {item.title}
                      </h4>

                      {/* Short Description */}
                      <p className="mt-0.5 line-clamp-2 text-[8.5px] leading-[11.5px] text-[#4a3620] lg:text-[9px] lg:leading-[12px]">
                        {cleanSummary}
                      </p>
                    </div>

                    {/* Centered Click Prompt (Clear Above the Bottom Wooden Roller) */}
                    <div className="text-center text-[8px] leading-none lg:text-[8.5px]">
                      <span className="italic text-[#6b5030] group-hover:text-[#231407]">
                        ( Click scroll to open )
                      </span>
                    </div>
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
                setTermFilter('latest');
                setTypeFilter('all');
              }}
              className="mt-2.5 border-2 border-[#7b552c] bg-[#4a2e14] px-3.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-100 hover:brightness-110"
            >
              Show Latest Scrolls (Week {latestWeek})
            </button>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════ */}
        {/* D. BOTTOM MEDIEVAL STUDY PROGRESS STATUS BAR                       */}
        {/* ═══════════════════════════════════════════════════════════════════ */}
        <div className="border-2 border-[#b78d4a] bg-[#0c1724]/95 px-3.5 py-2 shadow-[0_5px_0_#050a10]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5 text-amber-100">
              <BookOpen size={13} className="text-amber-300" />
              <span>
                MY STUDY PROGRESS: {readCount} / {totalScrolls} READ
              </span>
            </span>
            <span className="text-amber-300">
              {unreadRemaining > 0
                ? `${unreadRemaining} UNREAD SCROLL${unreadRemaining === 1 ? '' : 'S'} REMAINING · Next Auto-Drop: Sun 5:00 PM`
                : 'ALL STUDY SCROLLS READ ✓ · Next Auto-Drop: Sun 5:00 PM'}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2.5">
            {/* Segmented Medieval RPG Progress Bar */}
            <div className="flex min-w-[200px] flex-1 items-center gap-2">
              <div className="grid h-3 flex-1 grid-cols-[repeat(32,minmax(0,1fr))] gap-[2px] rounded-sm border border-[#8e6d39] bg-[#132234] p-[2px]">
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
              <span className="w-9 text-right font-mono text-[11px] font-black text-amber-200">
                {progressPct}%
              </span>
            </div>

            <span className="inline-flex items-center gap-1 text-[9.5px] font-bold text-emerald-300">
              <CheckCircle2 size={11} />
              <span>Mark scrolls as Read after reviewing</span>
            </span>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* STUDY HALL ARCHIVE MODAL (ALL 45 SCROLLS IN 3-PER-ROW SCROLL GRID) */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {isArchiveOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Study Hall Archive"
          onClick={() => setIsArchiveOpen(false)}
        >
          <div
            className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden border-2 border-[#c39856] bg-[#091810] text-amber-50 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Archive Header */}
            <div className="flex items-start justify-between gap-3 border-b-2 border-[#7e5b31] bg-[#2a1a0c] px-4 py-3.5 sm:px-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Archive size={16} className="text-amber-300" />
                  <h3 className="text-sm font-black uppercase tracking-wider text-amber-100 sm:text-base">
                    Study Hall Archive
                  </h3>
                  <span className="border border-amber-400/60 bg-amber-950/80 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-amber-200">
                    {subjectCode} · {totalScrolls} Scrolls
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-amber-100/80">
                  Browse every Lecture Note, Video Guide &amp; Lab Handout across Prelims, Midterms, and Finals.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsArchiveOpen(false)}
                aria-label="Close Study Hall Archive"
                className="shrink-0 cursor-pointer border border-amber-500/50 bg-black/40 p-1.5 text-amber-200 hover:bg-amber-950"
              >
                <X size={16} />
              </button>
            </div>

            {/* Archive Term & Type Filter Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-900/80 bg-[#0d2217] px-4 py-2.5 sm:px-5">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `ALL (${countsByTerm.all})` },
                    { id: 'prelim', label: `PRELIMS (${countsByTerm.prelim})` },
                    { id: 'midterm', label: `MIDTERMS (${countsByTerm.midterm})` },
                    { id: 'finals', label: `FINALS (${countsByTerm.finals})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setArchiveModalTerm(tab.id)}
                    className={`cursor-pointer border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider transition ${
                      archiveModalTerm === tab.id
                        ? 'border-amber-300 bg-amber-400 text-[#261404]'
                        : 'border-[#8f6938] bg-[#362311] text-amber-100 hover:border-amber-300'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: 'ALL TYPES' },
                    { id: 'notes', label: 'NOTES' },
                    { id: 'videos', label: 'VIDEOS' },
                    { id: 'labs', label: 'LABS' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setArchiveModalType(tab.id)}
                    className={`cursor-pointer border px-2 py-1 text-[10px] font-black uppercase transition ${
                      archiveModalType === tab.id
                        ? 'border-emerald-300 bg-emerald-600 text-white'
                        : 'border-emerald-800 bg-[#0a1b12] text-emerald-200 hover:border-emerald-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Archive Scrollable Week-by-Week 3-Per-Row Parchment Scroll Grid */}
            <div className="flex-1 space-y-5 overflow-y-auto bg-gradient-to-b from-[#0b1f14] via-[#091a11] to-[#06120c] p-4 sm:p-5">
              {archiveGroupedByWeek.map(([week, weekItems]) => {
                const termKey = inferStudyTermFromWeek(week);
                const termLabel = STUDY_TERM_META[termKey].label;
                return (
                  <div key={`archive-week-${week}`} className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#7e5b31]/60 pb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-black uppercase tracking-wider text-amber-200">
                          Week {week}
                        </span>
                        <span className="border border-amber-500/40 bg-amber-950/70 px-1.5 py-0.5 text-[9px] font-black uppercase text-amber-200">
                          {termLabel}
                        </span>
                        {week === latestWeek && (
                          <span className="border border-emerald-400/60 bg-emerald-900/80 px-1.5 py-0.5 text-[9px] font-black uppercase text-emerald-200">
                            Latest Week
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-[10px] text-emerald-200/75">
                        {weekItems.length} scroll{weekItems.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {/* 3-Per-Row Authentic 16-Bit Parchment Scroll Cards (1 1 1) */}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      {weekItems.map((item, idx) => {
                        const cat = getCategoryMeta(item);
                        const CatIcon = cat.icon;
                        const isRead = readScrollIds.has(item.id);
                        const estMin = estimateReadMinutes(item);
                        const numPrefix = String(idx + 1).padStart(2, '0');
                        const cleanSummary = item.content.replace(/\s+/g, ' ').trim();

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedScroll(item)}
                            className="group relative min-h-[190px] aspect-[1054/674] w-full cursor-pointer text-left transition duration-200 hover:-translate-y-1 focus:outline-none md:min-h-0 md:aspect-auto md:h-[178px] lg:h-[190px]"
                          >
                            <img
                              src="/images/study-scroll-frame.webp"
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)]"
                              style={{ imageRendering: 'pixelated' }}
                            />

                            <div className="relative z-10 flex h-full w-full flex-col justify-between px-[14.5%] pb-[20.5%] pt-[16.5%] text-[#26180b]">
                              <div>
                                <div className="flex items-start justify-between gap-1">
                                  <span
                                    className={`inline-flex shrink-0 items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wider shadow-sm lg:text-[7.5px] ${cat.pillClass}`}
                                  >
                                    <CatIcon size={8} />
                                    <span>{cat.label}</span>
                                  </span>

                                  <div className="flex flex-col items-end gap-0.5 text-[7px] font-extrabold leading-none">
                                    <span
                                      className={`rounded-[2px] border px-1 py-0.5 uppercase ${
                                        isRead
                                          ? 'border-emerald-700/60 bg-emerald-100 text-emerald-900'
                                          : 'border-[#b4833e] bg-[#fbf1d6] text-[#7c4209]'
                                      }`}
                                    >
                                      {isRead ? 'READ ✓' : `W${week} · UNREAD`}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 pt-0.5 text-[#6b4f2e]">
                                      <Clock size={7.5} />
                                      {estMin} min
                                    </span>
                                  </div>
                                </div>

                                <h4 className="mt-1 line-clamp-2 text-[10.5px] font-black leading-[13px] text-[#221509] group-hover:text-[#7c3a04] lg:text-[11px] lg:leading-[13.5px]">
                                  {numPrefix}. {item.title}
                                </h4>

                                <p className="mt-0.5 line-clamp-2 text-[8.5px] leading-[11.5px] text-[#4a3620] lg:text-[9px] lg:leading-[12px]">
                                  {cleanSummary}
                                </p>
                              </div>

                              <div className="text-center text-[8px] leading-none lg:text-[8.5px]">
                                <span className="italic text-[#6b5030] group-hover:text-[#231407]">
                                  ( Click scroll to open )
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PARCHMENT SCROLL READER (OPENS WHEN ANY SCROLL IS CLICKED)         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {selectedScroll && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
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
