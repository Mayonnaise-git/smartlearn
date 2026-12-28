'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award, Lock, Gem, Trophy,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge as UiBadge } from '@/components/ui/Badge';
import { PILOT_SUBJECTS } from '@/lib/constants';
import { useProfile } from '@/hooks/useProfile';
import {
  fetchSubmissions, ExtendedSubmission,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import {
  loadRealmProgressFromSupabase,
  calculateCanonicalAdventureXp,
  calculateCanonicalAdventureRelicCount,
} from '@/lib/game-engine/supabase-progress';
import type { SavedRealmProgress, GameDifficultyTier } from '@/lib/game-engine/types';
import {
  loadLogicGateTelemetry,
  type LogicGateStudentTelemetry,
} from '@/lib/game-engine/logic-gate-telemetry';

const TIERS: { id: GameDifficultyTier; label: string; color: string }[] = [
  { id: 'easy', label: 'Difficult', color: 'text-amber-300' },
  { id: 'intermediate', label: 'Need Practice', color: 'text-sky-300' },
  { id: 'advanced', label: 'Confident', color: 'text-fuchsia-300' },
];

const ACADEMIC_MILESTONES = [
  { points: 100, label: '100 Academic Points' },
  { points: 500, label: '500 Academic Points' },
  { points: 1000, label: '1,000 Academic Points' },
];

const LEVEL_REWARDS = [
  { level: 2, title: 'Rising Adventurer', description: 'Reach Level 2 in Adventure Mode.', reward: 'Level 2 Reward' },
  { level: 5, title: 'Experienced Adventurer', description: 'Reach Level 5 in Adventure Mode.', reward: 'Level 5 Reward' },
  { level: 10, title: 'Master Adventurer', description: 'Reach the maximum Level 10.', reward: 'Level 10 Reward' },
];

const TIER_PROGRESS_SUFFIX: Record<GameDifficultyTier, string> = {
  easy: 'struggling',
  intermediate: 'moderate',
  advanced: 'confident',
};

function getScenarioProgress(
  progress: Record<string, SavedRealmProgress>,
  scenarioId: string,
  tier: GameDifficultyTier
): SavedRealmProgress | undefined {
  return progress[`${scenarioId}::${TIER_PROGRESS_SUFFIX[tier]}`] || progress[scenarioId];
}

function PixelAchievementIcon({ file, alt }: { file: string; alt: string }) {
  return (
    <img
      src={`/images/achievement-icons/${file}.png`}
      alt={alt}
      aria-hidden="true"
      draggable={false}
      className="w-9 h-9 object-contain"
      style={{ imageRendering: 'pixelated' }}
    />
  );
}

function CollectionCard({
  title, description, unlocked, progress, footer, icon,
}: {
  title: string;
  description: string;
  unlocked: boolean;
  progress?: string;
  footer?: string;
  icon?: React.ReactNode;
}) {
  return (
    <Card className={`p-4 flex flex-col justify-between gap-3 border transition-all ${
      unlocked
        ? 'border-amber-400/40 bg-gradient-to-b from-[#29200d] to-[#10180f]'
        : 'border-emerald-950/70 bg-[#07150f] opacity-75'
    }`}>
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className={`w-11 h-11 flex items-center justify-center border ${
            unlocked ? 'bg-amber-950/50 border-amber-400/35' : 'bg-[#06100c] border-emerald-950'
          }`}>
            <span className={unlocked ? 'flex items-center justify-center' : 'flex items-center justify-center grayscale opacity-45'}>
              {icon || <Lock className="w-5 h-5 text-emerald-800" />}
            </span>
          </div>
          <UiBadge variant={unlocked ? 'gold' : 'neutral'}>{unlocked ? 'Earned' : 'Locked'}</UiBadge>
        </div>
        <h3 className="text-sm font-bold text-emerald-100">{title}</h3>
        <p className="text-xs text-emerald-400/70 mt-1.5 leading-relaxed">{description}</p>
        {progress && <p className="text-[11px] text-emerald-300/80 mt-2 font-mono">{progress}</p>}
      </div>
      <div className="pt-2 border-t border-emerald-900/50 text-[10px] text-emerald-500/80 uppercase tracking-wide">
        {footer || (unlocked ? 'Reward unlocked' : 'Keep learning to unlock')}
      </div>
    </Card>
  );
}

export default function AchievementsPage() {
  const { profile } = useProfile();
  const [academicPoints, setAcademicPoints] = useState<Record<string, number>>({});
  const [totalXp, setTotalXp] = useState(0);
  const [realmProgress, setRealmProgress] = useState<Record<string, SavedRealmProgress>>({});
  const [lgkTelemetry, setLgkTelemetry] = useState<LogicGateStudentTelemetry>(() =>
    loadLogicGateTelemetry('')
  );
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!profile?.id) return;
    try {
      setLoading(true);
      const [submissions, progress] = await Promise.all([
        fetchSubmissions(undefined, profile.id),
        loadRealmProgressFromSupabase(profile.id),
      ]);

      // Academic points are the sum of actual professor-awarded scores.
      // Each student can have only one submission per activity (DB unique key).
      // Pending/returned work and Adventure Mode XP are deliberately excluded.
      const pointsBySubject: Record<string, number> = { CP1: 0 };
      submissions.forEach((submission: ExtendedSubmission) => {
        const code = String(submission.subject_code || '').trim().toUpperCase();
        if (!Object.prototype.hasOwnProperty.call(pointsBySubject, code)) return;
        if (submission.status !== 'approved' && submission.status !== 'graded') return;
        const score = Number(submission.score);
        if (Number.isFinite(score) && score > 0) {
          pointsBySubject[code] += score;
        }
      });

      setAcademicPoints(pointsBySubject);
      setTotalXp(calculateCanonicalAdventureXp(progress));
      setRealmProgress(progress);
      setLgkTelemetry(loadLogicGateTelemetry(profile.id));
    } catch (error) {
      console.error('Error loading achievements:', error);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => { void loadData(); }, [loadData]);
  useRealtimeSubscription(
    ['ADVENTURE_PROGRESS_UPDATED', 'XP_UPDATED', 'SUBMISSIONS_UPDATED', 'ALL_DATA_CLEARED'],
    () => { void loadData(); }
  );

  const currentLevel = Math.min(10, Math.floor(Math.max(0, totalXp) / 200) + 1);
  const earnedAcademicBadges = PILOT_SUBJECTS.reduce((count, subject) => {
    const points = academicPoints[subject.code] || 0;
    return count + ACADEMIC_MILESTONES.filter((milestone) => points >= milestone.points).length;
  }, 0);
  const relicScenarios = GAME_SCENARIOS;
  const earnedRelicsCount = useMemo(
    () => calculateCanonicalAdventureRelicCount(realmProgress, relicScenarios),
    [realmProgress]
  );
  const completedRealmCount = relicScenarios.filter((scenario) =>
    Boolean(getScenarioProgress(realmProgress, scenario.id, scenario.difficultyTier)?.completed)
  ).length;

  // Preserve the existing Adventure mastery awards; these are separate from
  // academic badges and the 45 individual relics.
  const subjectTierAwards = useMemo(() => PILOT_SUBJECTS.flatMap((subject) =>
    TIERS.map((tier) => {
      const group = relicScenarios.filter((scenario) =>
        scenario.subjectCode === subject.code && scenario.difficultyTier === tier.id
      );
      const completed = group.filter((scenario) =>
        Boolean(getScenarioProgress(realmProgress, scenario.id, scenario.difficultyTier)?.completed)
      ).length;
      return {
        id: `${subject.code}_${tier.id}_conqueror`,
        title: `${subject.code} ${tier.label} Level Conqueror`,
        description: `Complete all five ${subject.code} topic realms on ${tier.label} difficulty.`,
        completed,
        total: group.length,
        unlocked: group.length === 5 && completed === 5,
        subject: subject.code,
        tier: tier.id,
      };
    })
  ), [relicScenarios, realmProgress]);

  const subjectOverallAwards = useMemo(() => PILOT_SUBJECTS.map((subject) => {
    const group = relicScenarios.filter((scenario) => scenario.subjectCode === subject.code);
    const completed = group.filter((scenario) =>
      Boolean(getScenarioProgress(realmProgress, scenario.id, scenario.difficultyTier)?.completed)
    ).length;
    return {
      id: `${subject.code}_overall_conqueror`,
      title: `${subject.code} Conqueror`,
      description: `Complete all 15 ${subject.code} topic realms across Difficult, Need Practice, and Confident difficulties.`,
      completed,
      total: group.length,
      unlocked: group.length === 15 && completed === 15,
      subject: subject.code,
    };
  }), [relicScenarios, realmProgress]);

  const allRealmsCompleted = relicScenarios.length > 0 && completedRealmCount === relicScenarios.length;

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Award className="w-7 h-7 text-amber-400" /> Achievements Gallery
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Academic milestones, Adventure relics, and Level rewards.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="min-w-[92px] border border-amber-500/30 bg-[#160f08] px-3 py-2 text-center">
            <Award className="w-4 h-4 mx-auto text-amber-300" />
            <p className="text-lg font-bold text-amber-200">{earnedAcademicBadges}/{PILOT_SUBJECTS.length * ACADEMIC_MILESTONES.length}</p>
            <p className="text-[9px] uppercase text-amber-100/70">Badges</p>
          </div>
          <div className="min-w-[92px] border border-cyan-500/30 bg-[#07151b] px-3 py-2 text-center">
            <Gem className="w-4 h-4 mx-auto text-cyan-300" />
            <p className="text-lg font-bold text-cyan-200">{earnedRelicsCount}/{relicScenarios.length}</p>
            <p className="text-[9px] uppercase text-cyan-100/70">Relics</p>
          </div>
          <div className="min-w-[92px] border border-yellow-500/30 bg-[#171306] px-3 py-2 text-center">
            <Trophy className="w-4 h-4 mx-auto text-yellow-300" />
            <p className="text-lg font-bold text-yellow-200">{LEVEL_REWARDS.filter((reward) => currentLevel >= reward.level).length}/3</p>
            <p className="text-[9px] uppercase text-yellow-100/70">Level Rewards</p>
          </div>
        </div>
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-300" />
          <h2 className="text-lg font-bold text-emerald-100">Academic Badges</h2>
        </div>
        <p className="text-xs text-emerald-400/70">
          Earn a simple badge for accumulating professor-awarded Academic Points in each subject. Adventure XP is not included.
        </p>
        {PILOT_SUBJECTS.map((subject) => {
          const points = academicPoints[subject.code] || 0;
          return (
            <div key={subject.code} className="space-y-2">
              <h3 className="text-sm font-bold text-amber-200">{subject.code} — {subject.name}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ACADEMIC_MILESTONES.map((milestone) => {
                  const unlocked = points >= milestone.points;
                  return (
                    <CollectionCard
                      key={`${subject.code}_${milestone.points}`}
                      title={milestone.label}
                      description={`Accumulate ${milestone.points.toLocaleString()} professor-awarded points in ${subject.code}.`}
                      unlocked={unlocked}
                      icon={<PixelAchievementIcon file={`academic-${milestone.points}`} alt={`${milestone.points} academic points badge`} />}
                      progress={`${Math.min(points, milestone.points).toLocaleString()} / ${milestone.points.toLocaleString()} points`}
                      footer={unlocked ? 'Academic milestone reached' : 'Academic activity points only'}
                    />
                  );
                })}
              </div>
              <p className="text-[11px] text-emerald-300/70 font-mono">Total {subject.code} Academic Points: {points.toLocaleString()}</p>
            </div>
          );
        })}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Gem className="w-5 h-5 text-cyan-300" />
          <h2 className="text-lg font-bold text-emerald-100">Adventure Relics</h2>
        </div>
        <p className="text-xs text-emerald-400/70">
          Earn a relic by achieving 3 stars (90% or higher) in an Adventure Mode realm.
        </p>
        {TIERS.map((tier) => (
          <div key={tier.id} className="space-y-3">
            <h3 className={`text-sm font-bold uppercase tracking-wider ${tier.color}`}>{tier.label} Relics</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relicScenarios.filter((scenario) => scenario.difficultyTier === tier.id).map((scenario) => {
                const progress = getScenarioProgress(realmProgress, scenario.id, scenario.difficultyTier);
                const unlocked = Boolean(progress?.relicUnlocked);
                return (
                  <CollectionCard
                    key={scenario.id}
                    title={scenario.relicReward.name}
                    description={scenario.relicReward.description}
                    icon={(() => {
                      const subjectScenarios = relicScenarios.filter((item) => item.subjectCode === scenario.subjectCode);
                      const getTopicName = (name: string) => name.replace(/\s+(Guided|Practice|Mastery)\s+Path Relic$/i, '').trim();
                      const topicNames = Array.from(new Set(subjectScenarios.map((item) => getTopicName(item.relicReward.name))));
                      const topicIndex = topicNames.indexOf(getTopicName(scenario.relicReward.name));
                      const subjectKey = String(scenario.subjectCode).toLowerCase();
                      const iconNumber = topicIndex >= 0 && topicIndex < 5 ? topicIndex + 1 : 1;
                      return <PixelAchievementIcon file={`relic-${subjectKey}-${iconNumber}`} alt={`${scenario.relicReward.name} icon`} />;
                    })()}
                    unlocked={unlocked}
                    progress={progress?.completed ? `Realm completed · Best score ${progress.bestScore}% · ${progress.stars}/3 stars` : 'Realm not completed yet'}
                    footer={unlocked ? 'Relic collected' : progress?.completed ? 'Improve to 90% for relic' : 'Complete realm and earn 3 stars'}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div className="border-t border-emerald-900/50 pt-4 space-y-3">
          <div className="flex items-center gap-2"><Trophy className="w-5 h-5 text-amber-300" /><h3 className="text-base font-bold text-emerald-100">Adventure Mastery Trophies</h3></div>
          <p className="text-xs text-emerald-400/70">Additional Adventure Mode milestones. These do not count toward the 45 individual relics.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectTierAwards.map((award) => (
              <CollectionCard
                key={award.id}
                title={award.title}
                description={award.description}
                icon={<PixelAchievementIcon file={`conqueror-${award.subject.toLowerCase()}`} alt={`${award.subject} conqueror icon`} />}
                unlocked={award.unlocked}
                progress={`${award.completed} / ${award.total} topic realms completed`}
                footer={award.unlocked ? 'Subject difficulty conquered' : 'Finish all five topic realms'}
              />
            ))}
            {subjectOverallAwards.map((award) => (
              <CollectionCard
                key={award.id}
                title={award.title}
                description={award.description}
                icon={<PixelAchievementIcon file={`conqueror-${award.subject.toLowerCase()}`} alt={`${award.subject} overall conqueror icon`} />}
                unlocked={award.unlocked}
                progress={`${award.completed} / ${award.total} topic realms completed`}
                footer={award.unlocked ? 'All subject difficulty tiers conquered' : 'Complete all 15 subject realms'}
              />
            ))}
            <CollectionCard
              title="SMARTLEARN — GRAND CHAMPION"
              description="Complete all 45 Adventure realms across CP1, Data Structures, and Database Management."
              icon={<PixelAchievementIcon file="grand-champion" alt="SmartLearn Grand Champion icon" />}
              unlocked={allRealmsCompleted}
              progress={`${completedRealmCount} / ${relicScenarios.length} total realms completed`}
              footer={allRealmsCompleted ? 'All Adventure realms conquered' : 'Complete every Adventure realm'}
            />
          </div>
        </div>

        <div className="border-t border-emerald-900/50 pt-4 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-sky-300" />
            <h3 className="text-base font-bold text-emerald-100">Logic Gate Keep Honors (CP1-CLO2)</h3>
          </div>
          <p className="text-xs text-emerald-400/70">
            Special gatekeeper honors earned by unmasking disguised spies, clearing shifts with 100% logic accuracy, and vanquishing 3x Final Bosses with the Arcane Logic Staff.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CollectionCard
              title="Impostor Hunter"
              description="Unmask and drop 5 disguised spies into the moat trapdoor in Logic Gate Keep."
              icon={
                <img
                  src="/images/logic-gate-keep/npc-citadel-judge.webp"
                  alt="Impostor Hunter"
                  className="w-9 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              }
              unlocked={lgkTelemetry.totalImpostorsUnmasked >= 5}
              progress={`${Math.min(5, lgkTelemetry.totalImpostorsUnmasked)} / 5 impostors unmasked`}
              footer={lgkTelemetry.totalImpostorsUnmasked >= 5 ? 'Honor unlocked' : 'Drop disguised spies via C++ logic'}
            />
            <CollectionCard
              title="Flawless Gatekeeper"
              description="Complete any Logic Gate Keep shift with 100% C++ control-structure accuracy."
              icon={
                <img
                  src="/images/logic-gate-keep/relic-royal-gem.png"
                  alt="Flawless Gatekeeper"
                  className="w-9 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              }
              unlocked={lgkTelemetry.flawlessClears >= 1}
              progress={`${lgkTelemetry.flawlessClears} flawless shift${lgkTelemetry.flawlessClears === 1 ? '' : 's'} · Best streak ${lgkTelemetry.bestStreak}x`}
              footer={lgkTelemetry.flawlessClears >= 1 ? 'Honor unlocked' : 'Finish a shift with 0 mistakes'}
            />
            <CollectionCard
              title="Arcane Staff Master"
              description="Vanquish a towering 3x Final Boss with the Arcane Logic Staff."
              icon={
                <img
                  src="/images/logic-gate-keep/prop-arcane-staff.webp"
                  alt="Arcane Staff Master"
                  className="w-9 h-9 object-contain"
                  style={{ imageRendering: 'pixelated' }}
                />
              }
              unlocked={lgkTelemetry.bossesVanquished >= 1}
              progress={`${lgkTelemetry.bossesVanquished} Final Boss${lgkTelemetry.bossesVanquished === 1 ? '' : 'es'} vanquished`}
              footer={lgkTelemetry.bossesVanquished >= 1 ? 'Honor unlocked' : 'Defeat a 2-phase Logic Gate Boss'}
            />
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-yellow-300" />
          <h2 className="text-lg font-bold text-emerald-100">Level Rewards</h2>
        </div>
        <p className="text-xs text-emerald-400/70">
          Adventure XP unlocks rewards at Levels 2, 5, and 10. Level 10 is the maximum level; XP continues accumulating after that.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {LEVEL_REWARDS.map((reward) => {
            const unlocked = currentLevel >= reward.level;
            return (
              <CollectionCard
                key={reward.level}
                title={reward.title}
                description={reward.description}
                icon={<PixelAchievementIcon file={`level-${reward.level}`} alt={`Level ${reward.level} reward icon`} />}
                unlocked={unlocked}
                progress={`Current level: ${currentLevel} / 10`}
                footer={unlocked ? reward.reward : `Unlock at Level ${reward.level}`}
              />
            );
          })}
        </div>
      </section>
      {loading && <p className="text-xs text-emerald-500/70 text-center">Syncing badges, relics, and rewards…</p>}
    </div>
  );
}
