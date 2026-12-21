'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Feather,
  LogOut,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  EntrancePassResult,
  EntrancePassTopicBreakdown,
  GeneratedEntranceQuestion,
  evaluateEntrancePassCapability,
  generateEntrancePassExam,
  saveEntrancePassResultAndNotify,
} from '@/lib/game-engine/entrance-pass-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';

interface EntrancePassGameProps {
  studentId: string;
  studentName: string;
  onComplete: (result: EntrancePassResult) => void;
  onExit: () => void;
}

const WIZARD_CORRECT_LINES = [
  'Splendid! Thy C++ knowledge shines true — STAMPED CORRECT!',
  'Wise answer, young scholar! The seal of approval is thine!',
  'Magnificent logic! Few apprentices grasp that so swiftly!',
  'Indeed! Thou hast earned the emerald ink seal!',
];

const WIZARD_WRONG_LINES = [
  'Hmm… a flaw in thy scroll! Stamped WRONG — study this well!',
  'Not quite, apprentice! The crimson seal marks a lesson to learn!',
  'Alas! That syntax falters — heed my note before the next scroll!',
  'Careful now! Even mages stumble — review the parchment explanation!',
];

/**
 * Animated Pixel-Art Wizard Professor built around the exact uploaded Wizard Head
 * (/images/wizard-professor-head.png), complete with Royal Violet Robe, Gold Rune Trim,
 * Glowing Arcane Crystal Staff, Stamping Hand, & Floating Candlelight Particles!
 */
function AnimatedWizardProfessor({
  stampState,
}: {
  stampState: 'idle' | 'correct' | 'wrong';
}) {
  const orbColor =
    stampState === 'correct'
      ? '#34d399'
      : stampState === 'wrong'
        ? '#f43f5e'
        : '#a855f7';
  const orbCore =
    stampState === 'correct'
      ? '#d1fae5'
      : stampState === 'wrong'
        ? '#fecdd3'
        : '#f5d0fe';

  return (
    <div
      className={`relative flex flex-col items-center select-none ${
        stampState !== 'idle' ? 'wizard-cast-anim' : 'pixel-idle-breathe'
      }`}
    >
      {/* Floating Arcane Sparkles around the Wizard */}
      <span className="realm-firefly pointer-events-none absolute -left-6 top-4 h-2 w-2 bg-purple-300 shadow-[0_0_8px_#c084fc]" />
      <span
        className="realm-firefly pointer-events-none absolute -right-6 top-8 h-2 w-2 bg-amber-300 shadow-[0_0_8px_#fde047]"
        style={{ animationDelay: '0.8s' }}
      />
      <span
        className="realm-firefly pointer-events-none absolute left-2 -top-2 h-1.5 w-1.5 bg-sky-300"
        style={{ animationDelay: '1.4s' }}
      />

      {/* Composite Wizard Sprite: Exact Uploaded Pixel Wizard Head + Custom Pixel Robe & Arcane Staff */}
      <div className="relative flex items-end justify-center">
        {/* Left Side: Gnarled Oak Arcane Staff with Glowing Pulsing Crystal Orb */}
        <svg
          viewBox="0 0 24 68"
          shapeRendering="crispEdges"
          className="h-36 w-12 -mr-4 z-20"
          style={{ imageRendering: 'pixelated' }}
          aria-hidden="true"
        >
          {/* Orb Glow Halo */}
          <rect x="4" y="2" width="16" height="16" fill={orbColor} opacity="0.25" className="realm-curse-glow" />
          {/* Staff Cradle Prongs */}
          <rect x="6" y="10" width="2" height="8" fill="#451a03" />
          <rect x="16" y="10" width="2" height="8" fill="#451a03" />
          <rect x="8" y="16" width="8" height="3" fill="#78350f" />
          {/* Glowing Arcane Crystal Orb */}
          <rect x="8" y="5" width="8" height="10" fill="#0f0a19" />
          <rect x="9" y="6" width="6" height="8" fill={orbColor} />
          <rect x="10" y="7" width="3" height="4" fill={orbCore} />
          <rect x="10" y="7" width="1" height="2" fill="#ffffff" />
          {/* Gold Staff Collar */}
          <rect x="9" y="19" width="6" height="3" fill="#fbbf24" />
          <rect x="10" y="19" width="2" height="2" fill="#fef08a" />
          {/* Carved Dark Oak Staff Shaft */}
          <rect x="10" y="22" width="4" height="44" fill="#1c0d04" />
          <rect x="11" y="22" width="2" height="44" fill="#78350f" />
          <rect x="11" y="24" width="1" height="40" fill="#b45309" />
          {/* Glowing Runes etched along the Staff */}
          <rect x="11" y="30" width="2" height="2" fill={orbColor} />
          <rect x="11" y="42" width="2" height="2" fill={orbColor} />
          <rect x="11" y="54" width="2" height="2" fill={orbColor} />
        </svg>

        {/* Center: Uploaded Pixel Wizard Head seamlessly seated onto Royal Purple Arcane Robe */}
        <div className="relative flex flex-col items-center">
          {/* Exact User-Provided Pixel-Art Wizard Head */}
          <img
            src="/images/wizard-professor-head.png"
            alt="Professor Wizard"
            className="relative z-20 h-24 w-24 object-contain -mb-5 drop-shadow-[0_4px_10px_rgba(0,0,0,0.75)]"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Matching Pixel-Art Royal Violet Robe, Gold Rune Stole, Sleeves & Wax Stamp Hand */}
          <svg
            viewBox="0 0 56 46"
            shapeRendering="crispEdges"
            className="relative z-10 h-24 w-32"
            style={{ imageRendering: 'pixelated' }}
            aria-hidden="true"
          >
            {/* Dark Pixel Outline Silhouette */}
            <rect x="10" y="2" width="36" height="10" fill="#12081f" />
            <rect x="6" y="10" width="44" height="34" fill="#12081f" />
            {/* Flowing Shoulder Mantle (Matches Wizard Hat Purple #7e57c2 / #4c1d95) */}
            <rect x="12" y="4" width="32" height="9" fill="#5b21b6" />
            <rect x="14" y="4" width="12" height="5" fill="#7c3aed" />
            <rect x="16" y="5" width="5" height="2" fill="#a78bfa" />
            {/* Gold Mantle Clasp */}
            <rect x="25" y="10" width="6" height="4" fill="#fbbf24" />
            <rect x="26" y="11" width="3" height="2" fill="#fef08a" />
            {/* Main Royal Indigo/Purple Wizard Robe Body */}
            <rect x="10" y="13" width="36" height="30" fill="#3b0764" />
            <rect x="12" y="14" width="14" height="28" fill="#581c87" />
            <rect x="34" y="14" width="10" height="28" fill="#2e1065" />
            {/* Gold Academic Rune Stole Down the Center */}
            <rect x="24" y="14" width="8" height="29" fill="#b45309" />
            <rect x="25" y="14" width="6" height="29" fill="#f59e0b" />
            <rect x="26" y="16" width="4" height="2" fill="#fef08a" />
            <rect x="27" y="21" width="2" height="2" fill="#4c1d95" />
            <rect x="27" y="27" width="2" height="2" fill="#4c1d95" />
            <rect x="27" y="33" width="2" height="2" fill="#4c1d95" />
            {/* Starry Pixel Shimmers on Robe */}
            <rect x="15" y="22" width="2" height="2" fill="#c084fc" />
            <rect x="18" y="32" width="2" height="2" fill="#fde047" />
            <rect x="39" y="24" width="2" height="2" fill="#c084fc" />
            <rect x="37" y="35" width="2" height="2" fill="#fde047" />
            {/* Left Sleeve holding Staff */}
            <rect x="4" y="14" width="8" height="14" fill="#4c1d95" />
            <rect x="5" y="25" width="6" height="3" fill="#fbbf24" />
            <rect x="5" y="28" width="4" height="4" fill="#e59866" />
            {/* Right Sleeve holding the Professor's Wax/Ink Stamp! */}
            <rect
              x="44"
              y={stampState !== 'idle' ? '18' : '14'}
              width="9"
              height="13"
              fill="#581c87"
            />
            <rect
              x="45"
              y={stampState !== 'idle' ? '28' : '24'}
              width="7"
              height="3"
              fill="#fbbf24"
            />
            {/* Hand & Medieval Wooden Stamp */}
            <rect
              x="46"
              y={stampState !== 'idle' ? '31' : '27'}
              width="5"
              height="4"
              fill="#e59866"
            />
            <rect
              x="45"
              y={stampState !== 'idle' ? '35' : '31'}
              width="7"
              height="5"
              fill={stampState === 'correct' ? '#10b981' : stampState === 'wrong' ? '#e11d48' : '#78350f'}
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

/** Medieval Stone Exam Hall Pixel Backdrop with Flickering Torches & Stained Glass */
function MedievalExamHallBackdrop() {
  return (
    <svg
      viewBox="0 0 360 120"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="pointer-events-none absolute inset-0 h-full w-full"
      style={{ imageRendering: 'pixelated' }}
      aria-hidden="true"
    >
      {/* Stone Hall Walls */}
      <rect x="0" y="0" width="360" height="120" fill="#130d1d" />
      <rect x="0" y="0" width="360" height="92" fill="#1b1229" />
      {/* Subtle Stone Brick Texture */}
      {[12, 54, 96, 138, 180, 222, 264, 306].map((x, idx) => (
        <g key={`brick-${x}`}>
          <rect x={x} y={14 + (idx % 2) * 18} width="26" height="8" fill="#231736" />
          <rect x={x + 12} y={50 + (idx % 2) * 14} width="24" height="8" fill="#231736" />
        </g>
      ))}
      {/* Grand Stained-Glass Gothic Arch Window Behind the Wizard */}
      <rect x="144" y="10" width="72" height="82" fill="#0d0714" />
      <rect x="150" y="16" width="60" height="76" fill="#2e1065" />
      <rect x="156" y="22" width="48" height="64" fill="#4c1d95" opacity="0.7" />
      <rect x="178" y="16" width="4" height="76" fill="#0d0714" />
      <rect x="150" y="48" width="60" height="4" fill="#0d0714" />
      {/* Moonlight through Stained Glass */}
      <rect x="160" y="26" width="14" height="18" fill="#a855f7" opacity="0.45" />
      <rect x="186" y="26" width="14" height="18" fill="#38bdf8" opacity="0.35" />
      <rect x="160" y="56" width="14" height="22" fill="#fbbf24" opacity="0.25" />
      <rect x="186" y="56" width="14" height="22" fill="#c084fc" opacity="0.35" />
      {/* Twin Flickering Medieval Wall Torches */}
      {[56, 294].map((tx) => (
        <g key={`torch-${tx}`}>
          <rect x={tx} y="44" width="6" height="20" fill="#451a03" />
          <rect x={tx - 2} y="42" width="10" height="4" fill="#78350f" />
          <g className="realm-curse-glow">
            <rect x={tx - 2} y="32" width="10" height="10" fill="#f59e0b" opacity="0.4" />
            <rect x={tx} y="34" width="6" height="8" fill="#f97316" />
            <rect x={tx + 1} y="31" width="4" height="7" fill="#fde047" />
            <rect x={tx + 2} y="34" width="2" height="3" fill="#ffffff" />
          </g>
        </g>
      ))}
      {/* Ancient Oak Professor Podium / Desk Rail at Bottom */}
      <rect x="0" y="92" width="360" height="6" fill="#78350f" />
      <rect x="0" y="98" width="360" height="22" fill="#451a03" />
      <rect x="0" y="92" width="360" height="2" fill="#b45309" />
    </svg>
  );
}

export function EntrancePassGame({
  studentId,
  studentName,
  onComplete,
  onExit,
}: EntrancePassGameProps) {
  const [questions] = useState<GeneratedEntranceQuestion[]>(() => generateEntrancePassExam());
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [stampResult, setStampResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [wizardLine, setWizardLine] = useState(
    'Welcome, candidate! Answer these 30 C++ scrolls honestly so the AI may gauge thy true capability.'
  );
  const [answersRecord, setAnswersRecord] = useState<
    Record<string, { topicId: string; cloCode: string; topicLabel: string; isCorrect: boolean }>
  >({});
  const [sfxMuted, setSfxMuted] = useState(false);
  const [finalResult, setFinalResult] = useState<EntrancePassResult | null>(null);
  const [saving, setSaving] = useState(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) window.clearTimeout(autoAdvanceTimerRef.current);
    };
  }, []);

  const currentQuestion = questions[currentIndex] || null;
  const correctSoFar = useMemo(
    () => Object.values(answersRecord).filter((a) => a.isCorrect).length,
    [answersRecord]
  );

  const handleToggleSfx = () => {
    const next = !sfxMuted;
    pixelSfx.muted = next;
    setSfxMuted(next);
  };

  const finishExam = async (
    finalMap: Record<string, { topicId: string; cloCode: string; topicLabel: string; isCorrect: boolean }>
  ) => {
    setSaving(true);
    const total = questions.length;
    const score = Object.values(finalMap).filter((a) => a.isCorrect).length;
    const evalRes = evaluateEntrancePassCapability(score, total);

    // Build per-topic breakdown
    const topicGroups = new Map<string, EntrancePassTopicBreakdown>();
    Object.values(finalMap).forEach((entry) => {
      const existing = topicGroups.get(entry.topicId) || {
        topicId: entry.topicId,
        cloCode: entry.cloCode,
        topicLabel: entry.topicLabel,
        correct: 0,
        total: 0,
        percentage: 0,
      };
      existing.total += 1;
      if (entry.isCorrect) existing.correct += 1;
      existing.percentage = Math.round((existing.correct / existing.total) * 100);
      topicGroups.set(entry.topicId, existing);
    });

    const result: EntrancePassResult = {
      studentId,
      studentName,
      score,
      total,
      percentage: evalRes.percentage,
      capabilityBand: evalRes.capabilityBand,
      unlockedTiers: evalRes.unlockedTiers,
      topicBreakdown: Array.from(topicGroups.values()),
      aiSummary: evalRes.aiSummary,
      completedAt: new Date().toISOString(),
    };

    await saveEntrancePassResultAndNotify(result);
    pixelSfx.playPurifyVictory();
    setSaving(false);
    setFinalResult(result);
  };

  const advanceToNextScroll = (
    latestMap: Record<string, { topicId: string; cloCode: string; topicLabel: string; isCorrect: boolean }>
  ) => {
    if (autoAdvanceTimerRef.current) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    const nextIdx = currentIndex + 1;
    if (nextIdx >= questions.length) {
      void finishExam(latestMap);
    } else {
      setCurrentIndex(nextIdx);
      setSelectedOptionId(null);
      setStampResult('idle');
      setWizardLine(
        `Scroll ${nextIdx + 1} of ${questions.length} — read the parchment carefully and mark thy answer.`
      );
    }
  };

  const handleSelectAndStamp = (optionId: string) => {
    if (!currentQuestion || stampResult !== 'idle' || saving) return;
    const chosen = currentQuestion.shuffledOptions.find((o) => o.id === optionId);
    if (!chosen) return;

    setSelectedOptionId(optionId);
    const isCorrect = chosen.isCorrect;
    setStampResult(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      pixelSfx.playStampCorrect();
      setWizardLine(WIZARD_CORRECT_LINES[currentIndex % WIZARD_CORRECT_LINES.length]);
    } else {
      pixelSfx.playStampWrong();
      setWizardLine(WIZARD_WRONG_LINES[currentIndex % WIZARD_WRONG_LINES.length]);
    }

    const updatedMap = {
      ...answersRecord,
      [currentQuestion.question.id]: {
        topicId: currentQuestion.question.topicId,
        cloCode: currentQuestion.question.cloCode,
        topicLabel: currentQuestion.question.topicLabel,
        isCorrect,
      },
    };
    setAnswersRecord(updatedMap);

    // Auto-turn parchment page smoothly after Wizard stamps it (slightly longer if wrong so they can read the note)
    autoAdvanceTimerRef.current = window.setTimeout(
      () => advanceToNextScroll(updatedMap),
      isCorrect ? 1450 : 2400
    );
  };

  // ── FINAL OFFICIAL ROYAL PLACEMENT DECREE (Exam Complete!) ────────────────
  if (finalResult) {
    const bandColor =
      finalResult.capabilityBand === 'high'
        ? 'border-emerald-400 bg-emerald-950/90 text-emerald-200'
        : finalResult.capabilityBand === 'medium'
          ? 'border-amber-400 bg-amber-950/90 text-amber-200'
          : 'border-rose-400 bg-rose-950/90 text-rose-200';

    return (
      <div className="overflow-hidden border-2 border-amber-500 bg-[#140e1f] shadow-2xl">
        <div className="relative flex flex-col items-center justify-center border-b-2 border-amber-600/70 px-6 py-6 text-center overflow-hidden">
          <MedievalExamHallBackdrop />
          <div className="relative z-10 flex flex-col items-center gap-2">
            <AnimatedWizardProfessor stampState="correct" />
            <span
              className={`border-2 px-3 py-1 text-[9px] font-black uppercase tracking-widest ${bandColor}`}
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {finalResult.capabilityBand.toUpperCase()} CAPABILITY PLACEMENT
            </span>
            <h2 className="mt-1 text-xl font-black text-amber-100">
              Royal Entrance Pass Sealed — {finalResult.score} / {finalResult.total} ({finalResult.percentage}%)
            </h2>
          </div>
        </div>

        {/* Medieval Parchment Placement Summary */}
        <div className="bg-[#f4e6c6] p-6 text-[#2c1a0e] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#b59461] pb-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-[#7c4d1a]">
                Registered Candidate
              </p>
              <p className="text-base font-black text-[#241307]">{finalResult.studentName}</p>
            </div>
            <div className="border-2 border-emerald-700 bg-emerald-100 px-3 py-1.5 text-right">
              <p className="text-[9px] font-black uppercase text-emerald-900">
                Realm Tiers Unlocked by AI
              </p>
              <p className="text-xs font-black uppercase text-emerald-800">
                {finalResult.unlockedTiers.join(' · ')}
              </p>
            </div>
          </div>

          <div className="border-2 border-[#9e7a47] bg-[#efe0bc] p-3.5 text-xs leading-5 text-[#2c1a0e]">
            <p className="font-black uppercase text-[10px] text-[#6d3f12] mb-1">
              SmartLearn AI Capability Report (Sent to Professor &amp; Admin):
            </p>
            <p>{finalResult.aiSummary}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {finalResult.topicBreakdown.map((tb) => (
              <div key={tb.topicId} className="border border-[#b59461] bg-[#f8eed6] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-black uppercase text-[#5c3610]">
                  <span>{tb.cloCode}</span>
                  <span>{tb.percentage}%</span>
                </div>
                <p className="text-xs font-bold text-[#241307]">{tb.topicLabel}</p>
                <div className="mt-1.5 h-2 w-full bg-[#d8c399]">
                  <div
                    className={`h-full ${
                      tb.percentage >= 80
                        ? 'bg-emerald-600'
                        : tb.percentage >= 50
                          ? 'bg-amber-600'
                          : 'bg-rose-600'
                    }`}
                    style={{ width: `${tb.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t-2 border-[#b59461]">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 size={15} /> Entrance Pass completed — this pre-test will no longer appear!
            </span>
            <button
              type="button"
              onClick={() => onComplete(finalResult)}
              className="inline-flex items-center gap-2 border-2 border-[#241307] bg-amber-500 px-5 py-2.5 text-xs font-black uppercase text-[#1e1005] shadow-[0_3px_0_#241307] hover:bg-amber-400"
            >
              <Award size={15} /> Enter Realms with Unlocked Tiers <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="space-y-4">
      {/* ── TOP HUD BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-purple-500/80 bg-[#140d21] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="border border-amber-400/80 bg-purple-950 px-2.5 py-1 text-[9px] font-black uppercase text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            CP1 ENTRANCE PASS · PRE-TEST
          </span>
          <span className="text-xs font-mono font-bold text-purple-200">
            Scroll {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-xs font-mono text-emerald-300">Correct: {correctSoFar}</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleToggleSfx}
            className="inline-flex items-center gap-1 border border-purple-600 bg-purple-950/70 px-2.5 py-1 text-[9px] font-bold uppercase text-purple-200 hover:border-amber-400"
          >
            {sfxMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
            <span>{sfxMuted ? 'Muted' : 'SFX'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2.5 py-1 text-[10px] font-bold uppercase text-stone-300 hover:border-amber-400"
          >
            <LogOut size={12} /> Exit
          </button>
        </div>
      </div>

      {/* ── MEDIEVAL EXAM HALL STAGE: PIXEL WIZARD PROFESSOR IN FRONT OF STUDENT ── */}
      <div className="overflow-hidden border-2 border-purple-500/80 bg-[#120b1d] shadow-2xl">
        <div className="relative flex h-56 w-full flex-col items-center justify-end overflow-hidden border-b-4 border-[#5c3210] pb-2">
          <MedievalExamHallBackdrop />

          {/* Wizard Professor Speech Bubble */}
          <div className="relative z-20 mb-1 max-w-md border-2 border-[#3b2511] bg-[#f7eccd] px-3.5 py-1.5 text-center text-[11px] font-bold text-[#241508] shadow-[0_3px_0_rgba(0,0,0,0.65)]">
            <span className="mr-1.5 text-[9px] font-black uppercase text-purple-900">
              ARCHMAGE PROFESSOR:
            </span>
            &ldquo;{wizardLine}&rdquo;
          </div>

          {/* Animated Pixel Wizard Professor behind the Exam Podium */}
          <div className="relative z-10">
            <AnimatedWizardProfessor stampState={stampResult} />
          </div>
        </div>

        {/* ── MEDIEVAL PARCHMENT EXAM PAPER DESK ── */}
        <div className="bg-[#2a170b] p-4 sm:p-6">
          {/* Parchment Sheet */}
          <div className="relative mx-auto max-w-3xl border-4 border-[#7c5628] bg-[#f4e6c6] p-5 sm:p-7 text-[#26160a] shadow-[0_8px_0_#140a04,inset_0_0_28px_rgba(124,86,40,0.28)]">
            {/* Corner Medieval Ink Brackets */}
            <span className="pointer-events-none absolute left-2 top-2 h-3 w-3 border-l-2 border-t-2 border-[#7c5628]" />
            <span className="pointer-events-none absolute right-2 top-2 h-3 w-3 border-r-2 border-t-2 border-[#7c5628]" />
            <span className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 border-[#7c5628]" />
            <span className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b-2 border-r-2 border-[#7c5628]" />

            {/* PARCHMENT HEADER: Registered Student Name (LEFT) + Wizard Stamp Zone (RIGHT) */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-dashed border-[#a6814c] pb-4">
              {/* Top-Left: Registered Student Name & Scroll Info */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#7c4d1a]">
                  <Feather size={12} />
                  <span>PLMun CITCS · Royal Entrance Examination</span>
                </div>
                <p className="text-base sm:text-lg font-black text-[#1f1005]">
                  Name: <span className="underline decoration-[#9e7238] decoration-2 underline-offset-4">{studentName}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold text-[#613b13]">
                  <span className="border border-[#9e7238] bg-[#e9d5aa] px-2 py-0.5">
                    {currentQuestion.question.cloCode} · {currentQuestion.question.topicLabel}
                  </span>
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                </div>
              </div>

              {/* Top-Right: Wizard Professor's Live Wax/Ink Stamp Area! */}
              <div className="relative flex h-16 w-36 shrink-0 items-center justify-center border-2 border-dashed border-[#b08d57] bg-[#eddcb7]/70">
                {stampResult === 'idle' ? (
                  <span className="text-center text-[8px] font-black uppercase tracking-wider text-[#9c7a47]">
                    PROFESSOR&apos;S
                    <br />
                    SEAL HERE
                  </span>
                ) : stampResult === 'correct' ? (
                  <div
                    key={`stamp-ok-${currentIndex}`}
                    className="stamp-slam-anim flex flex-col items-center justify-center border-4 border-emerald-700 bg-emerald-100/90 px-3 py-1 text-emerald-800 shadow-md"
                  >
                    <span className="flex items-center gap-1 text-xs font-black uppercase tracking-wider">
                      <CheckCircle2 size={14} /> CORRECT
                    </span>
                    <span className="text-[7px] font-black uppercase tracking-widest">
                      ARCHMAGE SEAL
                    </span>
                  </div>
                ) : (
                  <div
                    key={`stamp-no-${currentIndex}`}
                    className="stamp-slam-anim flex flex-col items-center justify-center border-4 border-rose-700 bg-rose-100/90 px-3 py-1 text-rose-800 shadow-md"
                  >
                    <span className="flex items-center gap-1 text-xs font-black uppercase tracking-wider">
                      <XCircle size={14} /> WRONG
                    </span>
                    <span className="text-[7px] font-black uppercase tracking-widest">
                      RED WAX SEAL
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* PARCHMENT QUESTION BODY */}
            <div className="mt-4 space-y-3">
              <p className="text-sm sm:text-base font-black leading-6 text-[#1e1005]">
                {currentIndex + 1}. {currentQuestion.question.prompt}
              </p>

              {currentQuestion.question.code && (
                <pre className="overflow-x-auto border-2 border-[#8c6633] bg-[#22150c] p-3 font-mono text-xs text-amber-200 shadow-inner">
                  <code>{currentQuestion.question.code}</code>
                </pre>
              )}

              {/* 4 Multiple-Choice Parchment Ink Options (No Coding!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {currentQuestion.shuffledOptions.map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  const isChosen = selectedOptionId === opt.id;
                  const revealed = stampResult !== 'idle';

                  let cardCls =
                    'border-[#9c7844] bg-[#fbf2dc] text-[#241307] hover:border-purple-700 hover:bg-[#f2e2be]';
                  if (revealed) {
                    if (opt.isCorrect) {
                      cardCls = 'border-emerald-700 bg-emerald-100 text-emerald-950 font-black';
                    } else if (isChosen) {
                      cardCls = 'border-rose-700 bg-rose-100 text-rose-950';
                    } else {
                      cardCls = 'border-[#c8b288] bg-[#efe2c2] text-[#7c6240] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={revealed || saving}
                      onClick={() => handleSelectAndStamp(opt.id)}
                      className={`flex items-start gap-2.5 border-2 p-3 text-left text-xs sm:text-sm font-bold transition shadow-[0_2px_0_rgba(80,50,20,0.35)] ${cardCls}`}
                    >
                      <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-current font-mono text-[11px] font-black">
                        {letter}
                      </span>
                      <span className="font-mono leading-5">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Brief Wizard Note after Stamping + Optional Immediate Next Page Button */}
              {stampResult !== 'idle' && (
                <div
                  className={`mt-3 flex flex-wrap items-center justify-between gap-3 border-2 p-3 text-xs ${
                    stampResult === 'correct'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-rose-700 bg-rose-50 text-rose-950'
                  }`}
                >
                  <p className="flex-1 leading-5">
                    <span className="font-black uppercase mr-1">Professor&apos;s Note:</span>
                    {currentQuestion.question.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => advanceToNextScroll(answersRecord)}
                    className="shrink-0 inline-flex items-center gap-1 border-2 border-[#241307] bg-amber-400 px-3 py-1.5 text-[10px] font-black uppercase text-[#1e1005] hover:bg-amber-300"
                  >
                    {currentIndex + 1 >= questions.length ? 'Seal Exam' : 'Next Scroll'} <ArrowRight size={12} />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Progress Ribbon */}
            <div className="mt-5 flex items-center gap-2 pt-3 border-t border-[#c4a774]">
              <ScrollText size={13} className="text-[#7c4d1a]" />
              <div className="h-2 flex-1 bg-[#dcc79c]">
                <div
                  className="h-full bg-purple-700 transition-all duration-300"
                  style={{ width: `${Math.round(((currentIndex + 1) / questions.length) * 100)}%` }}
                />
              </div>
              <span className="font-mono text-[10px] font-black text-[#613b13]">
                {Math.round(((currentIndex + 1) / questions.length) * 100)}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
