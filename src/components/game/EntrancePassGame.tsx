'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Feather,
  LogOut,
  Music,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  Cp1TopicId,
  EntrancePassResult,
  EntrancePassTopicBreakdown,
  GeneratedEntranceQuestion,
  REALM_PROFESSORS,
  evaluateEntrancePassCapability,
  generateEntrancePassExam,
  saveEntrancePassResultAndNotify,
} from '@/lib/game-engine/entrance-pass-bank';
import { pixelSfx } from '@/lib/game-engine/pixel-sfx';
import { evaluateAndEmitRealTimePerformanceAlerts } from '@/lib/ai/monitoring-engine';

interface EntrancePassGameProps {
  studentId: string;
  studentName: string;
  topicId: Cp1TopicId;
  realmTitle: string;
  cloCode: string;
  onComplete: (result: EntrancePassResult) => void;
  onExit: () => void;
}

const WIZARD_CORRECT_LINES = [
  'Splendid! Thy C++ knowledge shines true — stamped CORRECT!',
  'Wise answer, young scholar! Thou knowest thy craft well!',
  'Magnificent logic! Few apprentices grasp that so swiftly!',
  'Indeed! Thou hast earned the emerald archmage seal!',
];

const WIZARD_WRONG_LINES = [
  'Ooh! Caught off guard by that one? No worries—this is just a pre-test to map thy journey!',
  'Aha! A surprise twist! We shall master that exact concept together in the realms ahead!',
  'Ho-ho! Didn’t expect that yet? That’s completely fine—every mage starts by discovering what to learn!',
  'Interesting choice! No harm done—now thou knowest a new C++ secret for the road ahead!',
];

const ARCANE_IDLE_RUNES = ['᚛', '✦', 'ᛟ', '◈', 'ᛉ', '✧'];

/**
 * Full-Body Animated Pixel-Art Wizard Professor (/images/wizard-professor-full.webp)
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
        src="/images/wizard-professor-full.webp"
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
  topicId,
  realmTitle,
  cloCode,
  onComplete,
  onExit,
}: EntrancePassGameProps) {
  const professor = REALM_PROFESSORS[topicId] || REALM_PROFESSORS.cp1_variables;
  const hasAnimatedFrames = Boolean(professor.animationFrames);

  const [questions] = useState<GeneratedEntranceQuestion[]>(() => generateEntrancePassExam(topicId));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [stampResult, setStampResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [wizardPose, setWizardPose] = useState<
    'idle' | 'stamping' | 'happy' | 'drowsy' | 'looking' | 'casting'
  >('idle');
  const [sealRevealed, setSealRevealed] = useState(false);
  const [wizardLine, setWizardLine] = useState(
    `Welcome, candidate! Answer these 30 ${realmTitle} (${cloCode}) scrolls honestly so the AI may determine thy eligibility.`
  );
  const [answersRecord, setAnswersRecord] = useState<
    Record<string, { topicId: string; cloCode: string; topicLabel: string; isCorrect: boolean }>
  >({});
  const [sfxMuted, setSfxMuted] = useState(false);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [tabSwitches, setTabSwitches] = useState(0);
  const [finalResult, setFinalResult] = useState<EntrancePassResult | null>(null);
  const [saving, setSaving] = useState(false);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  // Cozy medieval exam hall chiptune BGM (stops cleanly on finish or exit)
  useEffect(() => {
    if (finalResult) {
      pixelSfx.stopBgm();
      return;
    }
    pixelSfx.startBgm('exam');
    return () => {
      pixelSfx.stopBgm();
      if (autoAdvanceTimerRef.current) window.clearTimeout(autoAdvanceTimerRef.current);
    };
  }, [finalResult]);

  // Soft Integrity Monitor (logs tab switches for Professor AI report without failing the pre-test)
  useEffect(() => {
    if (finalResult) return;
    const onVis = () => {
      if (document.hidden) {
        setTabSwitches((prev) => prev + 1);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [finalResult]);

  // Living Wizard Professor: randomly acts drowsy, looks away, casts desk spells, or chuckles warmly while waiting!
  useEffect(() => {
    if (finalResult || stampResult !== 'idle') return;
    const interval = window.setInterval(() => {
      const idleBehaviors: Array<'drowsy' | 'looking' | 'casting' | 'happy'> = [
        'drowsy',
        'looking',
        'casting',
        'happy',
      ];
      const picked = idleBehaviors[Math.floor(Math.random() * idleBehaviors.length)];
      setWizardPose(picked);
      window.setTimeout(() => {
        setWizardPose((curr) => (curr === picked ? 'idle' : curr));
      }, 2600);
    }, 4600);
    return () => window.clearInterval(interval);
  }, [finalResult, stampResult]);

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

  const handleToggleBgm = () => {
    const next = !bgmMuted;
    pixelSfx.bgmMuted = next;
    setBgmMuted(next);
  };

  const finishExam = async (
    finalMap: Record<string, { topicId: string; cloCode: string; topicLabel: string; isCorrect: boolean }>
  ) => {
    setSaving(true);
    const total = questions.length;
    const score = Object.values(finalMap).filter((a) => a.isCorrect).length;
    const evalRes = evaluateEntrancePassCapability(score, total, realmTitle);

    // Build topic breakdown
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

    const breakdownList = Array.from(topicGroups.values());
    const integrityNote =
      tabSwitches === 0
        ? 'Integrity: Verified (0 tab switches).'
        : `Integrity Note: ${tabSwitches} tab ${tabSwitches === 1 ? 'switch' : 'switches'} logged during pre-test.`;

    const result: EntrancePassResult = {
      studentId,
      studentName,
      topicId,
      realmTitle,
      cloCode,
      score,
      total,
      percentage: evalRes.percentage,
      capabilityBand: evalRes.capabilityBand,
      unlockedTiers: evalRes.unlockedTiers,
      topicBreakdown: breakdownList,
      tabSwitches,
      aiSummary: `${evalRes.aiSummary} ${integrityNote}`,
      completedAt: new Date().toISOString(),
    };

    await saveEntrancePassResultAndNotify(result);
    void evaluateAndEmitRealTimePerformanceAlerts({
      studentId,
      studentName,
      topicId,
      topicName: realmTitle,
      scorePercent: result.percentage,
      attempts: 1,
      unlockedTiers: result.unlockedTiers,
      source: 'entrance_pass',
    });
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
      pixelSfx.playPageTurn();
      setCurrentIndex(nextIdx);
      setSelectedOptionId(null);
      setStampResult('idle');
      setWizardPose('idle');
      setSealRevealed(false);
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
    pixelSfx.playQuillScratch();
    setStampResult(isCorrect ? 'correct' : 'wrong');
    setWizardPose('stamping');
    setSealRevealed(false);

    // Professor's hand presses their themed stamp down onto the still parchment -> crisp stamp SFX!
    window.setTimeout(() => {
      if (isCorrect) {
        pixelSfx.playStampCorrect();
        setWizardLine(professor.correctLines[currentIndex % professor.correctLines.length]);
      } else {
        pixelSfx.playStampWrong();
        setWizardLine(professor.wrongLines[currentIndex % professor.wrongLines.length]);
      }
    }, 120);

    // Wizard lifts hand back -> smiles happily on correct or stays warm/intrigued on wrong, revealing the round royal ink seal!
    window.setTimeout(() => {
      setWizardPose(isCorrect ? 'happy' : 'idle');
      setSealRevealed(true);
    }, 520);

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
          <div className="relative z-10 flex flex-col items-center gap-2.5">
            <div className="pixel-idle-breathe relative h-44 w-28 overflow-hidden border-2 border-amber-400/90 bg-[#141e26] shadow-[0_0_24px_rgba(251,191,36,0.35)]">
              <img
                src={professor.cardImage}
                alt={professor.name}
                className="h-full w-full object-cover object-center"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
              Sealed by {professor.name} · {professor.stampStyleLabel}
            </p>
            <span
              className={`border-2 px-3 py-1 text-[9px] font-black uppercase tracking-widest ${bandColor}`}
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              {finalResult.capabilityBand.toUpperCase()} CAPABILITY PLACEMENT
            </span>
            <h2 className="mt-1 text-xl font-black text-amber-100">
              {realmTitle} Entrance Pass Sealed — {finalResult.score} / {finalResult.total} ({finalResult.percentage}%)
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
              <Award size={15} /> Enter {realmTitle} <ArrowRight size={14} />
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
            {realmTitle.toUpperCase()} · ENTRANCE PASS
          </span>
          <span className="text-xs font-mono font-bold text-amber-200">
            Question {currentIndex + 1} / {questions.length}
          </span>
          <span className="text-xs font-mono text-emerald-300">Correct: {correctSoFar}</span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`hidden sm:inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase ${
              tabSwitches > 0
                ? 'border-amber-500/80 bg-amber-950/80 text-amber-200'
                : 'border-emerald-700 bg-emerald-950/70 text-emerald-300'
            }`}
            title="Tab switches are logged gently on your Professor AI placement report"
          >
            <ShieldAlert size={11} />
            {tabSwitches === 0 ? 'Verified' : `${tabSwitches} Tab ${tabSwitches === 1 ? 'Switch' : 'Switches'}`}
          </span>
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
            onClick={handleToggleBgm}
            className={`inline-flex items-center gap-1 border px-2 py-1 text-[9px] font-bold uppercase hover:border-amber-400 ${
              bgmMuted
                ? 'border-stone-700 bg-stone-900 text-stone-400'
                : 'border-sky-700 bg-sky-950/70 text-sky-200'
            }`}
          >
            <Music size={11} />
            <span>{bgmMuted ? 'BGM Off' : 'BGM'}</span>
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

      {/* ── EXACT PIXEL-ART MEDIEVAL EXAM HALL (100% STILL PARCHMENT + REALM PROFESSOR + SURPRISE ROUND STAMP!) ── */}
      <div className="relative mx-auto w-full overflow-hidden border-2 border-[#5c3918] bg-[#2a170b] shadow-2xl">
        {/* Frame 1 (Base Idle): Exact Pixel-Art Scene for this Realm's Professor! */}
        <img
          src={professor.hallImage}
          alt={`${professor.name} — ${realmTitle} Examination Hall`}
          className="block w-full h-auto select-none pointer-events-none"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* Living Pixel-Locked Professor Frames (Zero Cracking — Background, Desk & Parchment NEVER shift!) */}
        {professor.animationFrames &&
          (
            [
              { pose: 'stamping', src: professor.animationFrames.stamping },
              { pose: 'happy', src: professor.animationFrames.happy },
              { pose: 'drowsy', src: professor.animationFrames.drowsy },
              { pose: 'looking', src: professor.animationFrames.looking },
              { pose: 'casting', src: professor.animationFrames.casting },
            ] as const
          ).map((frame) => (
            <img
              key={frame.pose}
              src={frame.src}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 z-10 h-full w-full select-none pointer-events-none ${
                wizardPose === frame.pose ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ imageRendering: 'pixelated' }}
            />
          ))}

        {/* Themed Stamp Impact Aura for Professors without custom stamp arm frames yet */}
        {!hasAnimatedFrames && wizardPose === 'stamping' && (
          <div
            className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={professor.stampPos || { left: '69%', top: '61.5%' }}
          >
            <div
              className={`h-20 w-20 animate-ping rounded-full border-4 ${
                topicId === 'cp1_conditionals'
                  ? 'border-rose-400 bg-amber-400/25'
                  : topicId === 'cp1_loops'
                    ? 'border-sky-300 bg-cyan-400/25'
                    : topicId === 'cp1_functions'
                      ? 'border-orange-400 bg-amber-500/35'
                      : 'border-indigo-300 bg-purple-500/30'
              }`}
            />
          </div>
        )}

        {/* Subtle Ambient Flickering Torch Glows + Living Professor Idle Accents */}
        <span className="realm-curse-glow pointer-events-none absolute left-[12.5%] top-[16%] z-10 h-8 w-8 rounded-full bg-amber-400/20 blur-md" />
        <span className="realm-curse-glow pointer-events-none absolute right-[12.5%] top-[16%] z-10 h-8 w-8 rounded-full bg-amber-400/20 blur-md" />

        {wizardPose === 'drowsy' && hasAnimatedFrames && (
          <div className="pointer-events-none absolute left-[56%] top-[11%] z-20 flex gap-1">
            <span className="realm-firefly text-[10px] font-black text-sky-200 drop-shadow-[0_1px_2px_#000]">Z</span>
            <span className="realm-firefly text-xs font-black text-sky-300 drop-shadow-[0_1px_2px_#000]" style={{ animationDelay: '0.3s' }}>z</span>
            <span className="realm-firefly text-[9px] font-black text-indigo-200 drop-shadow-[0_1px_2px_#000]" style={{ animationDelay: '0.6s' }}>z</span>
          </div>
        )}

        {wizardPose === 'casting' && (
          <div className="pointer-events-none absolute left-[38%] top-[18%] z-20 flex gap-2">
            {professor.idleGlyphs.map((glyph, i) => (
              <span
                key={`${glyph}-${i}`}
                className="realm-firefly text-xs font-black text-amber-200 drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]"
                style={{ animationDelay: `${i * 0.22}s` }}
              >
                {glyph}
              </span>
            ))}
          </div>
        )}

        {/* Encouraging / Surprised Wizard Emote Badge beside Wizard's Hat (Never disheartening!) */}
        {sealRevealed && (
          <div
            key={`wiz-emote-${currentIndex}`}
            className={`stamp-slam-anim pointer-events-none absolute left-[58.5%] top-[9%] z-30 border-2 px-2 py-0.5 text-[10px] font-black shadow-[2px_2px_0_#000] ${
              stampResult === 'correct'
                ? 'border-emerald-400 bg-emerald-950/95 text-emerald-200'
                : 'border-amber-400 bg-amber-950/95 text-amber-200'
            }`}
            style={{ fontFamily: "'Press Start 2P', monospace" }}
          >
            {stampResult === 'correct' ? '✦!' : '!?'}
          </div>
        )}

        {/* LITERAL ROUND ROYAL CITCS INK SEAL (Zero Box! Blended like real wet ink on the top-right parchment!) */}
        {sealRevealed && (
          <div
            key={`round-seal-${currentIndex}`}
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
            style={professor.stampPos || { left: '69%', top: '61.5%' }}
          >
            <img
              src={
                stampResult === 'correct'
                  ? '/images/stamp-correct-seal.webp'
                  : '/images/stamp-wrong-seal.webp'
              }
              alt={stampResult === 'correct' ? 'Correct — Royal Seal of Approval' : 'Wrong — Professor Evaluation'}
              className="stamp-slam-anim h-16 w-16 sm:h-20 sm:w-20 md:h-24 md:w-24 object-contain mix-blend-multiply opacity-95 select-none"
            />
          </div>
        )}

        {/* LIVE INTERACTIVE PARCHMENT OVERLAY seated precisely inside the unified 1016x620 Judge-scale parchment region */}
        <div
          className="absolute z-20 flex flex-col justify-between overflow-y-auto px-3 py-2 sm:px-5 sm:py-2.5 text-[#2a190c]"
          style={{
            left: '20.4%',
            right: '20.4%',
            top: '54.4%',
            bottom: '1.0%',
          }}
        >
          {/* PARCHMENT HEADER: Registered Student Name (Top-Left; Top-Right intentionally blank so Wizard's stamp is a surprise!) */}
          <div className="flex items-start justify-between gap-2 pb-1.5">
            <div className="space-y-0.5 min-w-0 max-w-[68%]">
              <div className="flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-[#7c4d1a]">
                <Feather size={10} className="shrink-0" />
                <span className="truncate">PLMUN CITCS · ROYAL ENTRANCE EXAMINATION</span>
              </div>
              <p className="text-sm sm:text-base md:text-lg font-black leading-tight text-[#1d1005] truncate">
                Name: {studentName}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 text-[9px] sm:text-[10px] font-bold text-[#5c3914]">
                <span className="border border-[#c09f68] bg-[#e5d2a7] px-1.5 py-0.5">
                  {currentQuestion.question.cloCode} · {currentQuestion.question.topicLabel}
                </span>
                <span>
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </div>
            </div>
          </div>

          {/* PARCHMENT QUESTION BODY */}
          <div className="space-y-2 border-t border-[#cbb07d]/70 pt-2">
            <p className="text-xs sm:text-sm font-black leading-snug text-[#1e1005]">
              {currentIndex + 1}. {currentQuestion.question.prompt}
            </p>

            {currentQuestion.question.code && (
              <pre className="overflow-x-auto bg-[#362c24] px-3 py-1.5 font-mono text-[11px] sm:text-xs text-[#f5ebd4] shadow-[inset_0_2px_6px_rgba(0,0,0,0.5)]">
                <code>{currentQuestion.question.code}</code>
              </pre>
            )}

            {/* 4 Multiple-Choice Parchment Ink Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                    className={`flex items-center gap-2 border-2 px-2.5 py-1.5 sm:py-2 text-left text-[11px] sm:text-xs font-bold transition shadow-[0_1px_0_rgba(80,50,20,0.28)] ${cardCls}`}
                  >
                    <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center border border-[#9e7c47] bg-[#f4e7c8] font-mono text-[10px] font-black text-[#4a2e10]">
                      {letter}
                    </span>
                    <span className="font-mono leading-tight">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Encouraging Professor Note after Stamping + Optional Immediate Next Page Button */}
            {stampResult !== 'idle' && (
              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-2 px-2.5 py-1.5 text-[10px] sm:text-[11px] ${
                  stampResult === 'correct'
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-950'
                    : 'border-amber-700 bg-amber-50 text-amber-950'
                }`}
              >
                <p className="flex-1 leading-4">
                  <span className="font-black uppercase mr-1">Professor:</span>
                  {wizardLine} <span className="opacity-85">({currentQuestion.question.explanation})</span>
                </p>
                <button
                  type="button"
                  onClick={() => advanceToNextScroll(answersRecord)}
                  className="shrink-0 inline-flex items-center gap-1 border-2 border-[#241307] bg-amber-400 px-2.5 py-1 text-[9px] font-black uppercase text-[#1e1005] hover:bg-amber-300"
                >
                  {currentIndex + 1 >= questions.length ? 'Seal Exam' : 'Next'} <ArrowRight size={11} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
