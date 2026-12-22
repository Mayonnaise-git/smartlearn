'use client';

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  X,
  ExternalLink,
  Code2,
  AlertTriangle,
  Sparkles,
  FileText,
  Gamepad2,
  CheckCircle2,
  Circle,
  Calendar,
  Printer,
  Clock,
} from 'lucide-react';
import {
  CORE_STUDY_SCROLLS,
  STUDY_MATERIAL_TYPE_META,
  STUDY_TERM_META,
  StudyScrollMaterial,
  StudyTermPeriod,
  getStudentScrollTimeStatus,
  inferStudyTermFromWeek,
  isScrollVisibleToStudent,
  resolveScrollWeek,
} from '@/lib/study-scrolls';
import { CANONICAL_TOPICS } from '@/lib/constants';
import { Cp1TopicId, REALM_PROFESSORS } from '@/lib/game-engine/entrance-pass-bank';

type StatusFilter = 'all' | 'this-week' | 'past' | 'unread' | 'completed';

interface StudyScrollModalProps {
  /** Specific CP1 topicId (e.g. 'cp1_variables') OR 'all' for the full Prelims/Midterms/Finals Study Library */
  topicId: string;
  realmName: string;
  topicName: string;
  materials: StudyScrollMaterial[];
  activeWeek: number;
  initialTermFilter?: 'all' | StudyTermPeriod;
  initialStatusFilter?: StatusFilter;
  readScrollIds?: Set<string>;
  onToggleRead?: (scrollId: string, nextRead: boolean) => void;
  aiFocusNote?: string | null;
  canEnterRealm?: boolean;
  onEnterRealm?: () => void;
  onClose: () => void;
}

export function StudyScrollModal({
  topicId,
  realmName,
  topicName,
  materials,
  activeWeek,
  initialTermFilter = 'all',
  initialStatusFilter = 'all',
  readScrollIds = new Set(),
  onToggleRead,
  aiFocusNote,
  canEnterRealm = false,
  onEnterRealm,
  onClose,
}: StudyScrollModalProps) {
  const isAllMode = topicId === 'all';
  const coreRef = !isAllMode ? CORE_STUDY_SCROLLS[topicId] : undefined;
  const prof = !isAllMode ? REALM_PROFESSORS[topicId as Cp1TopicId] : undefined;

  const [termFilter, setTermFilter] = useState<'all' | StudyTermPeriod>(initialTermFilter);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter);

  // Only show materials unlocked for the student's current syllabus week (or explicit Advance Study)
  const visibleMaterials = useMemo(
    () =>
      materials
        .filter((m) => isScrollVisibleToStudent(m, activeWeek))
        .filter((m) => isAllMode || m.topicId === topicId),
    [materials, activeWeek, isAllMode, topicId]
  );

  const filteredMaterials = useMemo(() => {
    return visibleMaterials.filter((item) => {
      const week = resolveScrollWeek(item);
      const term = inferStudyTermFromWeek(week);
      const timeStatus = getStudentScrollTimeStatus(item, activeWeek);
      const isRead = readScrollIds.has(item.id);

      if (isAllMode && termFilter !== 'all' && term !== termFilter) return false;
      if (statusFilter === 'this-week' && timeStatus !== 'this-week') return false;
      if (statusFilter === 'past' && timeStatus !== 'past') return false;
      if (statusFilter === 'unread' && isRead) return false;
      if (statusFilter === 'completed' && !isRead) return false;
      return true;
    });
  }, [visibleMaterials, activeWeek, readScrollIds, isAllMode, termFilter, statusFilter]);

  // Group cleanly by Week (This Week pinned first, then Advance Study, then Past Weeks newest -> oldest)
  const groupedByWeek = useMemo(() => {
    const map = new Map<number, StudyScrollMaterial[]>();
    for (const item of filteredMaterials) {
      const w = resolveScrollWeek(item);
      const list = map.get(w) || [];
      list.push(item);
      map.set(w, list);
    }
    return Array.from(map.entries()).sort(([wA], [wB]) => {
      const rank = (w: number) => (w === activeWeek ? 0 : w > activeWeek ? 1 : 2);
      const rA = rank(wA);
      const rB = rank(wB);
      if (rA !== rB) return rA - rB;
      // Past weeks in ascending chronological order (Week 1, Week 2, Week 3...)
      return wA - wB;
    });
  }, [filteredMaterials, activeWeek]);

  const unreadCount = useMemo(
    () => visibleMaterials.filter((m) => !readScrollIds.has(m.id)).length,
    [visibleMaterials, readScrollIds]
  );
  const completedCount = visibleMaterials.length - unreadCount;
  const thisWeekCount = useMemo(
    () => visibleMaterials.filter((m) => resolveScrollWeek(m) === activeWeek).length,
    [visibleMaterials, activeWeek]
  );

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=880,height=720');
    if (!win) return;
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const materialsHtml = filteredMaterials
      .map((m) => {
        const week = resolveScrollWeek(m);
        const termLabel = STUDY_TERM_META[inferStudyTermFromWeek(week)].label;
        return `
        <div class="card">
          <div class="meta">Week ${week} · ${esc(termLabel)} · ${esc(STUDY_MATERIAL_TYPE_META[m.materialType]?.label || m.materialType)} · Posted by ${esc(m.authorName)}</div>
          <h3>${esc(m.title)}</h3>
          ${m.content ? `<p>${esc(m.content).replace(/\n/g, '<br/>')}</p>` : ''}
          ${m.codeSnippet ? `<pre><code>${esc(m.codeSnippet)}</code></pre>` : ''}
          ${m.attachmentUrl ? `<p class="link">Reference Link: ${esc(m.attachmentUrl)}</p>` : ''}
        </div>`;
      })
      .join('');
    const coreHtml = coreRef
      ? `
        <div class="card">
          <div class="meta">Core ${esc(coreRef.cloCode)} Reference Scroll</div>
          <h3>${esc(realmName)} — ${esc(topicName)}</h3>
          <p>${esc(coreRef.summary)}</p>
          <ul>${coreRef.keyPoints.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          <pre><code>${esc(coreRef.codeExample.code)}</code></pre>
          <p><strong>Common Traps:</strong></p>
          <ul>${coreRef.commonPitfalls.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        </div>`
      : '';

    win.document.write(`<!doctype html>
      <html>
        <head>
          <title>SmartLearn Study Scroll — ${esc(realmName)}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; color: #111827; padding: 28px; max-width: 820px; margin: 0 auto; line-height: 1.5; }
            h1 { margin: 0 0 4px; font-size: 22px; }
            .sub { color: #4b5563; font-size: 13px; margin-bottom: 20px; }
            .card { border: 1px solid #d1d5db; border-radius: 6px; padding: 16px; margin-bottom: 16px; }
            .meta { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #047857; margin-bottom: 4px; }
            h3 { margin: 0 0 8px; font-size: 16px; }
            pre { background: #f3f4f6; padding: 12px; border-radius: 4px; overflow-x: auto; font-size: 12px; }
            .link { font-size: 12px; color: #1d4ed8; word-break: break-all; }
          </style>
        </head>
        <body>
          <h1>SmartLearn Study Scroll: ${esc(realmName)}</h1>
          <div class="sub">${esc(topicName)} · Active Syllabus Week ${activeWeek}${prof ? ` · Examiner: ${esc(prof.name)}` : ''}</div>
          ${materialsHtml}
          ${coreHtml}
          <script>window.onload = () => { window.print(); };</script>
        </body>
      </html>`);
    win.document.close();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden border-2 border-amber-400/80 bg-[#0c1411] shadow-[0_0_40px_rgba(251,191,36,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── HEADER ── */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-amber-500/40 bg-gradient-to-r from-[#1a130b] via-[#131d17] to-[#111521] px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {prof ? (
              <img
                src={prof.iconImage}
                alt={prof.name}
                className="h-12 w-12 shrink-0 border border-amber-400/70 object-cover"
                style={{ imageRendering: 'pixelated' }}
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center border border-amber-400/60 bg-amber-950/60 text-amber-300">
                <BookOpen size={22} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="border border-amber-400/60 bg-amber-950/80 px-2 py-0.5 text-[9px] font-black uppercase tracking-widest text-amber-200">
                  STUDY SCROLL · {coreRef?.cloCode || `WEEK ${activeWeek} LIBRARY`}
                </span>
                <span className="border border-sky-400/60 bg-sky-950/80 px-2 py-0.5 text-[9px] font-black uppercase text-sky-200">
                  {STUDY_TERM_META[inferStudyTermFromWeek(activeWeek)].label} · Week {activeWeek}
                </span>
                <span className="border border-emerald-400/60 bg-emerald-950/80 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-200">
                  {completedCount}/{visibleMaterials.length} Read
                </span>
              </div>
              <h2 className="mt-1 truncate text-base font-black text-amber-100 sm:text-lg">
                {realmName} — {topicName}
              </h2>
              <p className="text-[11px] text-emerald-200/70">
                {prof
                  ? `Curated under ${prof.name} (${prof.title})`
                  : 'New weekly materials auto-publish every Sunday at 5:00 PM · Future weeks stay hidden until due.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Study Scroll"
            className="border border-stone-700 bg-stone-900/80 p-2 text-stone-300 transition hover:border-amber-400 hover:text-amber-200"
          >
            <X size={16} />
          </button>
        </div>

        {/* ── FILTER BAR (Prelims / Midterms / Finals + This Week / Past / Unread / Completed) ── */}
        <div className="border-b border-emerald-900/80 bg-[#08120e] px-5 py-3 space-y-2">
          {isAllMode && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-300 mr-1">
                Term:
              </span>
              <button
                type="button"
                onClick={() => setTermFilter('all')}
                className={`border px-2.5 py-1 text-[10px] font-black uppercase transition ${
                  termFilter === 'all'
                    ? 'border-sky-400 bg-sky-400 text-slate-950'
                    : 'border-sky-900 bg-[#06131c] text-sky-200 hover:border-sky-500'
                }`}
              >
                All Terms
              </button>
              {(['prelim', 'midterm', 'finals'] as StudyTermPeriod[]).map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setTermFilter(term)}
                  className={`border px-2.5 py-1 text-[10px] font-black uppercase transition ${
                    termFilter === term
                      ? 'border-sky-400 bg-sky-400 text-slate-950'
                      : 'border-sky-900 bg-[#06131c] text-sky-200 hover:border-sky-500'
                  }`}
                >
                  {STUDY_TERM_META[term].shortLabel}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 mr-1">
                View:
              </span>
              {(
                [
                  { id: 'all', label: `All (${visibleMaterials.length})` },
                  { id: 'this-week', label: `This Week · W${activeWeek} (${thisWeekCount})` },
                  { id: 'past', label: 'Past Materials' },
                  { id: 'unread', label: `Unread (${unreadCount})` },
                  { id: 'completed', label: `Read ✓ (${completedCount})` },
                ] as { id: StatusFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`border px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                    statusFilter === tab.id
                      ? 'border-amber-400 bg-amber-400 text-amber-950'
                      : 'border-emerald-900 bg-[#0a1a14] text-emerald-200 hover:border-amber-400/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-300/75">
              <Clock size={11} /> Next auto-drop: Sunday · 5:00 PM
            </span>
          </div>
        </div>

        {/* ── SCROLLABLE BODY ── */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {/* AI Focus Callout (when AI recommends reviewing this topic) */}
          {aiFocusNote && (
            <div className="flex items-start gap-3 border border-purple-400/60 bg-purple-950/40 p-3.5 text-xs text-purple-100">
              <Sparkles size={16} className="mt-0.5 shrink-0 text-purple-300" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                  AI Recommended Review Focus
                </p>
                <p className="mt-0.5 leading-5 text-purple-100/90">{aiFocusNote}</p>
              </div>
            </div>
          )}

          {/* Section 1: Week-by-Week Segregated Study Materials */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
                <FileText size={14} />
                <span>Weekly Modules &amp; Materials ({filteredMaterials.length})</span>
              </h3>
            </div>

            {groupedByWeek.length === 0 ? (
              <div className="border border-emerald-900/70 bg-[#08120e] p-4 text-xs text-emerald-200/70">
                {visibleMaterials.length === 0 ? (
                  <>
                    No weekly scrolls have been published for this view yet. Future weeks stay hidden until their{' '}
                    <strong className="text-amber-200">Sunday 5:00 PM</strong> release so you can focus on one week at a time.
                    {coreRef && (
                      <>
                        {' '}Use the built-in <strong className="text-amber-200">Core {coreRef.cloCode} Reference Scroll</strong> below to prepare!
                      </>
                    )}
                  </>
                ) : (
                  <>No materials match this filter right now. Try switching to <strong>All</strong> above.</>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {groupedByWeek.map(([week, items]) => {
                  const term = inferStudyTermFromWeek(week);
                  const isCurrentWeek = week === activeWeek;
                  const isAdvanceWeek = week > activeWeek;
                  const weekReadCount = items.filter((i) => readScrollIds.has(i.id)).length;
                  const allWeekRead = weekReadCount === items.length;

                  return (
                    <div
                      key={week}
                      className={`border p-3.5 space-y-3 ${
                        isCurrentWeek
                          ? 'border-amber-400/80 bg-[#14170c]'
                          : isAdvanceWeek
                            ? 'border-purple-500/70 bg-[#130d1d]'
                            : 'border-emerald-800/80 bg-[#081510]'
                      }`}
                    >
                      {/* Week Banner Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`border px-2 py-0.5 text-[10px] font-black uppercase ${
                              isCurrentWeek
                                ? 'border-amber-300 bg-amber-400 text-amber-950'
                                : isAdvanceWeek
                                  ? 'border-purple-400 bg-purple-950 text-purple-200'
                                  : 'border-emerald-600/70 bg-emerald-950 text-emerald-200'
                            }`}
                          >
                            WEEK {week}
                          </span>
                          <span className="border border-sky-700/60 bg-sky-950/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-sky-200">
                            {STUDY_TERM_META[term].label}
                          </span>
                          {isCurrentWeek ? (
                            <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                              ★ Dedicated to This Week
                            </span>
                          ) : isAdvanceWeek ? (
                            <span className="text-[10px] font-black uppercase tracking-wider text-purple-300">
                              Advance Study (Released Early by Professor)
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/75">
                              Past Material · Review Archive
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold uppercase ${
                            allWeekRead ? 'text-emerald-300' : 'text-amber-200/80'
                          }`}
                        >
                          {allWeekRead ? 'Completed ✓' : `${weekReadCount}/${items.length} Read`}
                        </span>
                      </div>

                      {/* Materials Inside This Week */}
                      <div className="space-y-3">
                        {items.map((item) => {
                          const meta =
                            STUDY_MATERIAL_TYPE_META[item.materialType] ||
                            STUDY_MATERIAL_TYPE_META.notes;
                          const isRead = readScrollIds.has(item.id);
                          const topicMeta = CANONICAL_TOPICS.find((t) => t.id === item.topicId);

                          return (
                            <article
                              key={item.id}
                              className={`border p-4 space-y-2.5 transition ${
                                isRead
                                  ? 'border-emerald-900/70 bg-[#07110d] opacity-90'
                                  : 'border-emerald-700/80 bg-[#091812]'
                              }`}
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span
                                      className={`border px-2 py-0.5 text-[9px] font-black uppercase ${meta.badgeClass}`}
                                    >
                                      {meta.label}
                                    </span>
                                    {isAllMode && topicMeta && (
                                      <span className="border border-amber-700/60 bg-amber-950/60 px-1.5 py-0.5 text-[9px] font-bold text-amber-200">
                                        {topicMeta.realm_title}
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-200/60">
                                      <Calendar size={11} />
                                      {new Date(item.createdAt).toLocaleDateString()}
                                    </span>
                                    <span className="text-[10px] font-semibold text-amber-200/80">
                                      by {item.authorName}
                                    </span>
                                  </div>
                                  <h4 className="mt-1.5 text-sm font-black text-emerald-50">
                                    {item.title}
                                  </h4>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {onToggleRead && (
                                    <button
                                      type="button"
                                      onClick={() => onToggleRead(item.id, !isRead)}
                                      className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[10px] font-black uppercase transition ${
                                        isRead
                                          ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200 hover:bg-emerald-900'
                                          : 'border-amber-400/70 bg-amber-950/60 text-amber-200 hover:bg-amber-400 hover:text-amber-950'
                                      }`}
                                    >
                                      {isRead ? <CheckCircle2 size={12} /> : <Circle size={12} />}
                                      <span>{isRead ? 'Read ✓' : 'Mark as Read'}</span>
                                    </button>
                                  )}
                                  {item.attachmentUrl && (
                                    <a
                                      href={item.attachmentUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 border border-sky-400/70 bg-sky-950/80 px-3 py-1.5 text-[10px] font-black uppercase text-sky-200 transition hover:bg-sky-400 hover:text-slate-950"
                                    >
                                      <ExternalLink size={12} />
                                      <span>{item.attachmentLabel || 'Open Attachment'}</span>
                                    </a>
                                  )}
                                </div>
                              </div>

                              {item.content && (
                                <p className="whitespace-pre-line text-xs leading-5 text-emerald-100/85">
                                  {item.content}
                                </p>
                              )}

                              {item.codeSnippet && (
                                <pre className="overflow-x-auto border border-emerald-900 bg-[#050c09] p-3 font-mono text-[11px] leading-5 text-emerald-200">
                                  <code>{item.codeSnippet}</code>
                                </pre>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Built-In Core CP1 Reference Scroll (when viewing a specific Realm) */}
          {coreRef && (
            <section className="space-y-3 border-t border-emerald-900/70 pt-4">
              <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                <BookOpen size={14} />
                <span>Core {coreRef.cloCode} Reference Scroll</span>
              </h3>

              <div className="border border-amber-800/60 bg-[#14110b] p-4 space-y-3.5">
                <p className="text-xs leading-5 text-amber-100/90">{coreRef.summary}</p>

                {/* Key Concepts */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-black uppercase tracking-wider text-emerald-300">
                    Key Rules to Master
                  </p>
                  <ul className="space-y-1.5">
                    {coreRef.keyPoints.map((pt, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs leading-5 text-stone-200">
                        <CheckCircle2 size={13} className="mt-1 shrink-0 text-emerald-400" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Code Example */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
                      <Code2 size={12} />
                      <span>{coreRef.codeExample.caption}</span>
                    </p>
                    <span className="border border-sky-700/60 bg-sky-950/60 px-1.5 py-0.5 text-[9px] font-mono text-sky-200">
                      {coreRef.codeExample.language}
                    </span>
                  </div>
                  <pre className="overflow-x-auto border border-stone-800 bg-[#080a0d] p-3 font-mono text-[11px] leading-5 text-sky-100">
                    <code>{coreRef.codeExample.code}</code>
                  </pre>
                </div>

                {/* Common Pitfalls */}
                <div className="border border-rose-900/60 bg-rose-950/25 p-3 space-y-1.5">
                  <p className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-rose-300">
                    <AlertTriangle size={12} />
                    <span>Common Traps to Avoid</span>
                  </p>
                  <ul className="space-y-1 text-xs leading-5 text-rose-100/85">
                    {coreRef.commonPitfalls.map((trap, idx) => (
                      <li key={idx}>• {trap}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* ── FOOTER ── */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-900/80 bg-[#08100d] px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="border border-stone-700 bg-stone-900 px-4 py-2 text-xs font-bold uppercase text-stone-300 hover:border-stone-500 hover:text-white"
            >
              Close Scroll
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 border border-sky-500/70 bg-sky-950/80 px-3.5 py-2 text-xs font-bold uppercase text-sky-200 hover:bg-sky-400 hover:text-slate-950"
            >
              <Printer size={13} />
              <span>Save / Print PDF</span>
            </button>
          </div>
          {canEnterRealm && onEnterRealm && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEnterRealm();
              }}
              className="inline-flex items-center gap-2 border-2 border-amber-400 bg-amber-400 px-4 py-2 text-xs font-black uppercase text-amber-950 transition hover:bg-amber-300"
            >
              <Gamepad2 size={14} />
              <span>Ready? Enter Realm</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
