'use client';

import React from 'react';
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
  Calendar,
  Printer,
} from 'lucide-react';
import {
  CORE_STUDY_SCROLLS,
  STUDY_MATERIAL_TYPE_META,
  StudyScrollMaterial,
} from '@/lib/study-scrolls';
import { Cp1TopicId, REALM_PROFESSORS } from '@/lib/game-engine/entrance-pass-bank';

interface StudyScrollModalProps {
  topicId: string;
  realmName: string;
  topicName: string;
  materials: StudyScrollMaterial[];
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
  aiFocusNote,
  canEnterRealm = false,
  onEnterRealm,
  onClose,
}: StudyScrollModalProps) {
  const coreRef = CORE_STUDY_SCROLLS[topicId];
  const prof = REALM_PROFESSORS[topicId as Cp1TopicId];
  const publishedMaterials = materials.filter((m) => m.isPublished);

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=880,height=720');
    if (!win) return;
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const materialsHtml = publishedMaterials
      .map(
        (m) => `
        <div class="card">
          <div class="meta">${esc(STUDY_MATERIAL_TYPE_META[m.materialType]?.label || m.materialType)} · Posted by ${esc(m.authorName)}</div>
          <h3>${esc(m.title)}</h3>
          ${m.content ? `<p>${esc(m.content).replace(/\n/g, '<br/>')}</p>` : ''}
          ${m.codeSnippet ? `<pre><code>${esc(m.codeSnippet)}</code></pre>` : ''}
          ${m.attachmentUrl ? `<p class="link">Reference Link: ${esc(m.attachmentUrl)}</p>` : ''}
        </div>`
      )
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
          <div class="sub">${esc(topicName)}${prof ? ` · Examiner: ${esc(prof.name)}` : ''}</div>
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
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden border-2 border-amber-400/80 bg-[#0c1411] shadow-[0_0_40px_rgba(251,191,36,0.2)]"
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
                  STUDY SCROLL · {coreRef?.cloCode || 'MODULE'}
                </span>
                {publishedMaterials.length > 0 && (
                  <span className="border border-emerald-400/60 bg-emerald-950/80 px-2 py-0.5 text-[9px] font-black uppercase text-emerald-200">
                    {publishedMaterials.length} Professor Material{publishedMaterials.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <h2 className="mt-1 truncate text-base font-black text-amber-100 sm:text-lg">
                {realmName} — {topicName}
              </h2>
              {prof && (
                <p className="text-[11px] text-emerald-200/70">
                  Curated under {prof.name} ({prof.title})
                </p>
              )}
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

          {/* Section 1: Professor-Posted Modules & Study Materials */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-300">
                <FileText size={14} />
                <span>Professor Modules &amp; Materials ({publishedMaterials.length})</span>
              </h3>
            </div>

            {publishedMaterials.length === 0 ? (
              <div className="border border-emerald-900/70 bg-[#08120e] p-3.5 text-xs text-emerald-200/65">
                Your professor hasn&apos;t posted extra slides or handouts for this Realm yet. Use the built-in{' '}
                <strong className="text-amber-200">Core CP1 Reference Scroll</strong> below to prepare!
              </div>
            ) : (
              <div className="space-y-3">
                {publishedMaterials.map((item) => {
                  const meta = STUDY_MATERIAL_TYPE_META[item.materialType] || STUDY_MATERIAL_TYPE_META.notes;
                  return (
                    <article
                      key={item.id}
                      className="border border-emerald-800/80 bg-[#091711] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`border px-2 py-0.5 text-[9px] font-black uppercase ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-200/60">
                              <Calendar size={11} />
                              {new Date(item.createdAt).toLocaleDateString()}
                            </span>
                            <span className="text-[10px] font-semibold text-amber-200/80">
                              by {item.authorName}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-sm font-black text-emerald-50">{item.title}</h4>
                        </div>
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
            )}
          </section>

          {/* Section 2: Built-In Core CP1 Reference Scroll */}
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
