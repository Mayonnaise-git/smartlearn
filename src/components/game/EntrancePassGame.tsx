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
 * Full-Body Animated Pixel-Art Wizard Professor (/images/wizard-professor-full.png)
 * Matching the exact wizard head, royal violet robes, oak crystal staff (right hand),
 * and medieval wax/ink stamp (left hand) — with dynamic arcane orb glow & stamp motion!
 */
function AnimatedWizardProfessor({
  stampState,
}: {
  stampState: 'idle' | 'correct' | 'wrong';
}) {
  const orbGlow =
    stampState === 'correct'
      ? 'drop-shadow-[0_0_18px_rgba(52,211,153,0.9)]'
      : stampState === 'wrong'
        ? 'drop-shadow-[0_0_18px_rgba(244,63,94,0.9)]'
        : 'drop-shadow-[0_6px_16px_rgba(139,92,246,0.55)]';

  return (
    <div
      className={`relative flex flex-col items-center select-none ${
        stampState !== 'idle' ? 'wizard-cast-anim' : 'pixel-idle-breathe'
      }`}
    >
      {/* Floating Arcane Sparkles around the Wizard & Staff Orb */}
      <span className="realm-firefly pointer-events-none absolute left-2 top-3 h-2 w-2 bg-purple-300 shadow-[0_0_10px_#c084fc]" />
      <span
        className="realm-firefly pointer-events-none absolute right-2 top-8 h-2 w-2 bg-amber-300 shadow-[0_0_10px_#fde047]"
        style={{ animationDelay: '0.8s' }}
      />
      <span
        className="realm-firefly pointer-events-none absolute left-8 top-0 h-1.5 w-1.5 bg-sky-300"
        style={{ animationDelay: '1.4s' }}
      />

      {/* Full-Body High-Craft Pixel-Art Wizard Professor (Staff in Right Hand, Stamp in Left Hand!) */}
      <img
        src="/images/wizard-professor-full.png"
        alt="Archmage Wizard Professor holding Arcane Staff and Examination Stamp"
        className={`relative z-10 h-44 w-44 sm:h-48 sm:w-48 object-contain ${orbGlow}`}
        style={{ imageRendering: 'pixelated' }}
      />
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
  const [stampHandActive, setStampHandActive] = useState(false);
  const [sealRevealed, setSealRevealed] = useState(false);
  const [deskShake, setDeskShake] = useState(false);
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
      setStampHandActive(false);
      setSealRevealed(false);
      setDeskShake(false);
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
    setStampHandActive(true);
    setSealRevealed(false);

    // Wizard's arm physically slams the brass stamp onto the parchment at ~340ms -> reveal ink/wax seal + desk thud!
    window.setTimeout(() => {
      setSealRevealed(true);
      setDeskShake(true);
      if (isCorrect) {
        pixelSfx.playStampCorrect();
        setWizardLine(WIZARD_CORRECT_LINES[currentIndex % WIZARD_CORRECT_LINES.length]);
      } else {
        pixelSfx.playStampWrong();
        setWizardLine(WIZARD_WRONG_LINES[currentIndex % WIZARD_WRONG_LINES.length]);
      }
      window.setTimeout(() => setDeskShake(false), 320);
    }, 340);

    window.setTimeout(() => {
      setStampHandActive(false);
    }, 820);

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
      isCorrect ? 1750 : 2700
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
      {/* ── COMPACT TOP HUD BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-amber-700/60 bg-[#140d1d] px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="border border-amber-400/80 bg-purple-950 px-2 py-0.5 text-[8px] font-black uppercase text-amber-300"
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            CP1 ENTRANCE PASS
          </span>
          <span className="text-xs font-mono font-bold text-amber-200">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-xs font-mono text-emerald-300">Correct: {correctSoFar}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSfx}
            className="inline-flex items-center gap-1 border border-purple-600 bg-purple-950/70 px-2 py-1 text-[9px] font-bold uppercase text-purple-200 hover:border-amber-400"
          >
            {sfxMuted ? <VolumeX size={11} /> : <Volume2 size={11} />}
            <span>{sfxMuted ? 'Muted' : 'SFX'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 border border-stone-700 bg-stone-900 px-2 py-1 text-[10px] font-bold uppercase text-stone-300 hover:border-amber-400"
          >
            <LogOut size={11} /> Exit
          </button>
        </div>
      </div>

      {/* ── SINGLE-VIEWPORT MEDIEVAL EXAM HALL: WIZARD AT DESK + DECKLED PARCHMENT + POV HANDS ── */}
      <div
        className={`relative overflow-hidden border-2 border-[#5c3918] shadow-2xl ${
          deskShake ? 'stage-crit-shake' : ''
        }`}
        style={{
          backgroundImage: "url('/images/medieval-exam-hall-bg.jpg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          imageRendering: 'pixelated',
        }}
      >
        {/* UPPER HALL BAND: Grand Stained Glass, Owl, Torches + Archmage Wizard seated squarely at the Desk Edge */}
        <div className="relative z-10 flex h-44 sm:h-48 w-full items-end justify-center overflow-visible">
          {/* Wizard Professor leaning right onto the wooden desk edge (no blocking speech bubble!) */}
          <div className="relative z-20 translate-y-4">
            <img
              src="/images/wizard-professor-full.png"
              alt="Archmage Wizard Professor"
              className={`h-44 w-44 sm:h-48 sm:w-48 object-contain select-none ${
                stampResult !== 'idle' ? 'wizard-cast-anim' : 'pixel-idle-breathe'
              } ${
                stampResult === 'correct'
                  ? 'drop-shadow-[0_0_16px_rgba(52,211,153,0.85)]'
                  : stampResult === 'wrong'
                    ? 'drop-shadow-[0_0_16px_rgba(244,63,94,0.85)]'
                    : 'drop-shadow-[0_6px_14px_rgba(0,0,0,0.7)]'
              }`}
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>

        {/* LOWER WOODEN DESK BAND: Aged Deckled Medieval Parchment + Bottom-Corner POV Hands */}
        <div className="relative z-20 px-4 pt-2 pb-7 sm:px-14 sm:pt-2 sm:pb-8">
          {/* COMPACT FIRST-PERSON POV LEFT HAND resting on the wooden desk beside the parchment */}
          <img
            src="/images/student-pov-left-hand.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none hidden sm:block absolute -bottom-3 left-2 lg:left-6 z-30 h-28 lg:h-32 w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)] pixel-idle-breathe"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* COMPACT FIRST-PERSON POV RIGHT HAND WITH QUILL resting on the wooden desk */}
          <img
            src="/images/student-pov-right-hand.png"
            alt=""
            aria-hidden="true"
            className={`pointer-events-none select-none hidden sm:block absolute -bottom-3 right-2 lg:right-6 z-30 h-32 lg:h-36 w-auto object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.65)] ${
              stampResult !== 'idle' ? 'pov-quill-write' : 'pixel-idle-breathe'
            }`}
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Aged Medieval Parchment Sheet (deckled paper feel, flush on the wooden planks!) */}
          <div
            className="relative z-20 mx-auto max-w-2xl bg-[#efe1be] px-6 py-5 sm:px-8 sm:py-6 text-[#2a190c] shadow-[0_10px_28px_rgba(0,0,0,0.72),inset_0_0_32px_rgba(139,94,43,0.34)] border border-[#b9965d]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, rgba(255,248,225,0.65), transparent 55%), radial-gradient(circle at 85% 80%, rgba(168,125,65,0.22), transparent 50%)',
            }}
          >
            {/* PARCHMENT HEADER: Registered Student Name (LEFT) + Wizard Stamp Zone (RIGHT) */}
            <div className="flex flex-wrap items-start justify-between gap-4 pb-3.5">
              {/* Top-Left: Registered Student Name & Scroll Info */}
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#7c4d1a]">
                  <Feather size={11} />
                  <span>PLMUN CITCS · ROYAL ENTRANCE EXAMINATION</span>
                </div>
                <p className="text-lg sm:text-xl font-black text-[#1d1005]">
                  Name: {studentName}
                </p>
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#5c3914]">
                  <span className="border border-[#c09f68] bg-[#e5d2a7] px-2 py-0.5">
                    {currentQuestion.question.cloCode} · {currentQuestion.question.topicLabel}
                  </span>
                  <span>
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                </div>
              </div>

              {/* Top-Right: Wizard Professor's Live Wax/Ink Stamp Area + Physical Reaching Wizard Hand Animation! */}
              <div className="relative flex h-16 w-36 shrink-0 items-center justify-center border-2 border-dashed border-[#a6834e] bg-[#e9d7b0]/75">
                {/* Wizard's actual purple-sleeved arm + brass stamp reaching down & physically stamping the parchment! */}
                {stampHandActive && (
                  <img
                    key={`wiz-hand-${currentIndex}`}
                    src="/images/wizard-stamp-arm.png"
                    alt=""
                    aria-hidden="true"
                    className="wizard-hand-stamp-anim pointer-events-none absolute -top-24 -left-24 z-50 h-44 w-44 max-w-none object-contain drop-shadow-[0_10px_16px_rgba(0,0,0,0.75)]"
                    style={{ imageRendering: 'pixelated' }}
                  />
                )}

                {!sealRevealed ? (
                  <span className="text-center text-[8px] font-black uppercase tracking-wider text-[#8c6b3b]">
                    PROFESSOR&apos;S
                    <br />
                    SEAL HERE
                  </span>
                ) : stampResult === 'correct' ? (
                  <div
                    key={`stamp-ok-${currentIndex}`}
                    className="stamp-slam-anim flex flex-col items-center justify-center border-4 border-emerald-700 bg-emerald-100/95 px-3 py-1 text-emerald-800 shadow-md"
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
                    className="stamp-slam-anim flex flex-col items-center justify-center border-4 border-rose-700 bg-rose-100/95 px-3 py-1 text-rose-800 shadow-md"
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
            <div className="mt-2 space-y-3 border-t border-[#cbb07d] pt-3.5">
              <p className="text-sm sm:text-base font-black leading-6 text-[#1e1005]">
                {currentIndex + 1}. {currentQuestion.question.prompt}
              </p>

              {currentQuestion.question.code && (
                <pre className="overflow-x-auto bg-[#362c24] px-4 py-2.5 font-mono text-xs sm:text-sm text-[#f5ebd4] shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
                  <code>{currentQuestion.question.code}</code>
                </pre>
              )}

              {/* 4 Multiple-Choice Parchment Ink Options (Matching Mockup's Aged Paper Cards!) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {currentQuestion.shuffledOptions.map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  const isChosen = selectedOptionId === opt.id;
                  const revealed = stampResult !== 'idle';

                  let cardCls =
                    'border-[#bfa06a] bg-[#e8d6ad] text-[#241307] hover:border-[#6d4518] hover:bg-[#dfc896]';
                  if (revealed) {
                    if (opt.isCorrect) {
                      cardCls = 'border-emerald-700 bg-emerald-100 text-emerald-950 font-black';
                    } else if (isChosen) {
                      cardCls = 'border-rose-700 bg-rose-100 text-rose-950';
                    } else {
                      cardCls = 'border-[#ccb384] bg-[#e6d6b4] text-[#7c6240] opacity-70';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={revealed || saving}
                      onClick={() => handleSelectAndStamp(opt.id)}
                      className={`flex items-center gap-3 border-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold transition shadow-[0_2px_0_rgba(80,50,20,0.28)] ${cardCls}`}
                    >
                      <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center border border-[#9e7c47] bg-[#f4e7c8] font-mono text-xs font-black text-[#4a2e10]">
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
                  className={`mt-2 flex flex-wrap items-center justify-between gap-3 border-2 p-2.5 text-xs ${
                    stampResult === 'correct'
                      ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                      : 'border-rose-700 bg-rose-50 text-rose-950'
                  }`}
                >
                  <p className="flex-1 leading-5">
                    <span className="font-black uppercase mr-1">Archmage Professor:</span>
                    &ldquo;{wizardLine}&rdquo; — {currentQuestion.question.explanation}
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
          </div>
        </div>
      </div>
    </div>
  );
}
