'use client';

import { useEffect, useMemo, useState } from 'react';
import { PixelCharacter, CharacterConfig, DEFAULT_CHARACTER } from '@/components/character/PixelCharacter';
import { CharacterCustomizer } from '@/components/character/CharacterCustomizer';
import { Shirt, Award, Compass, LayoutDashboard, Trophy, X, Shield, Gem, Check, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { fetchSubmissions, ExtendedSubmission, updateStudentEquippedReward } from '@/lib/data-service';
import { PILOT_SUBJECTS } from '@/lib/constants';
import { GAME_SCENARIOS } from '@/lib/game-engine/scenarios';
import { loadRealmProgressFromSupabase, calculateCanonicalAdventureXp } from '@/lib/game-engine/supabase-progress';
import type { SavedRealmProgress } from '@/lib/game-engine/types';

interface PixelHUDProps {
  totalXp: number;
  userName: string;
  characterConfig?: CharacterConfig;
  characterReady?: boolean;
  onUpdateCharacter?: (newConfig: CharacterConfig) => void;
  profileId?: string;
  equippedRewardType?: string | null;
  equippedRewardId?: string | null;
}

export function PixelHUD({
  totalXp,
  userName,
  characterConfig = DEFAULT_CHARACTER,
  characterReady = true,
  onUpdateCharacter,
  profileId,
  equippedRewardType = null,
  equippedRewardId = null,
}: PixelHUDProps) {
  const pathname = usePathname();
  const [isWardrobeOpen, setIsWardrobeOpen] = useState(false);
  const [isEquipOpen, setIsEquipOpen] = useState(false);
  const [rewardTab, setRewardTab] = useState<'badge' | 'relic' | 'level'>('badge');
  const [rewardOptions, setRewardOptions] = useState<{ id: string; type: 'badge' | 'relic' | 'level'; title: string; subtitle: string; unlocked: boolean; color: string; artwork: string }[]>([]);
  const [selectedReward, setSelectedReward] = useState<{ type: string | null; id: string | null }>({ type: equippedRewardType, id: equippedRewardId });
  const [savingReward, setSavingReward] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');

  // Adventure XP determines the student's level. Health is not currently
  // implemented as a gameplay mechanic, so it is intentionally not displayed.
  const level = Math.min(10, Math.floor(Math.max(0, totalXp) / 200) + 1);

  const numStars = Math.min(10, Math.max(2, Math.floor(totalXp / 50)));

  useEffect(() => {
    setSelectedReward({ type: equippedRewardType || null, id: equippedRewardId || null });
  }, [equippedRewardType, equippedRewardId]);

  useEffect(() => {
    if (!isEquipOpen || !profileId) return;
    let active = true;
    const loadOptions = async () => {
      try {
        const [submissions, progress] = await Promise.all([
          fetchSubmissions(undefined, profileId),
          loadRealmProgressFromSupabase(profileId),
        ]);
        const pointsBySubject: Record<string, number> = { CP1: 0, DS: 0, DBM: 0 };
        submissions.forEach((submission: ExtendedSubmission) => {
          const code = String(submission.subject_code || '').trim().toUpperCase();
          if (!(code in pointsBySubject) || (submission.status !== 'approved' && submission.status !== 'graded')) return;
          const score = Number(submission.score);
          if (Number.isFinite(score) && score > 0) pointsBySubject[code] += score;
        });
        const options: typeof rewardOptions = [];
        PILOT_SUBJECTS.forEach((subject) => [100, 500, 1000].forEach((points) => {
          options.push({ id: `${subject.code}:${points}`, type: 'badge', title: `${subject.code} ${points.toLocaleString()} Points`, subtitle: 'Academic Badge', unlocked: (pointsBySubject[subject.code] || 0) >= points, color: points === 100 ? 'bronze' : points === 500 ? 'silver' : 'gold', artwork: `/images/rewards/academic-${points}.png` });
        }));
        GAME_SCENARIOS.forEach((scenario) => {
          const key = `${scenario.id}::${scenario.difficultyTier === 'easy' ? 'struggling' : scenario.difficultyTier === 'intermediate' ? 'moderate' : 'confident'}`;
          const saved = progress[key] || progress[scenario.id];
          const subjectKey = scenario.subjectCode.toLowerCase();
          const stage = scenario.difficultyTier === 'easy' ? 1 : scenario.difficultyTier === 'intermediate' ? 2 : 4;
          options.push({ id: scenario.id, type: 'relic', title: scenario.relicReward.name, subtitle: `${scenario.subjectCode} · ${scenario.difficultyTier}`, unlocked: Boolean(saved?.relicUnlocked), color: scenario.subjectCode === 'CP1' ? 'blue' : scenario.subjectCode === 'DS' ? 'green' : 'pink', artwork: `/images/rewards/relic-${subjectKey}-${stage}.png` });
        });
        const level = Math.min(10, Math.floor(Math.max(0, calculateCanonicalAdventureXp(progress)) / 200) + 1);
        [{ level: 2, title: 'Rising Adventurer' }, { level: 5, title: 'Experienced Adventurer' }, { level: 10, title: 'Master Adventurer' }].forEach((reward) => {
          options.push({ id: `level:${reward.level}`, type: 'level', title: reward.title, subtitle: `Level ${reward.level} Reward`, unlocked: level >= reward.level, color: 'gold', artwork: `/images/rewards/level-${reward.level}.png` });
        });
        const allCompleted = GAME_SCENARIOS.length > 0 && GAME_SCENARIOS.every((scenario) => {
          const suffix = scenario.difficultyTier === 'easy' ? 'struggling' : scenario.difficultyTier === 'intermediate' ? 'moderate' : 'confident';
          return Boolean((progress[`${scenario.id}::${suffix}`] || progress[scenario.id])?.completed);
        });
        // Tier Conquerors mirror the Achievements Gallery: each requires all five
        // topic realms for one subject and one difficulty tier to be completed.
        const conquerorTiers = [
          { id: 'easy', label: 'Difficult', suffix: 'struggling' },
          { id: 'intermediate', label: 'Need Practice', suffix: 'moderate' },
          { id: 'advanced', label: 'Confident', suffix: 'confident' },
        ] as const;
        (['CP1', 'DS', 'DBM'] as const).forEach((subjectCode) => {
          const subjectKey = subjectCode.toLowerCase();
          conquerorTiers.forEach((tier) => {
            const tierScenarios = GAME_SCENARIOS.filter(
              (scenario) => scenario.subjectCode === subjectCode && scenario.difficultyTier === tier.id
            );
            const completedCount = tierScenarios.filter((scenario) => {
              const saved = progress[`${scenario.id}::${tier.suffix}`] || progress[scenario.id];
              return Boolean(saved?.completed);
            }).length;
            options.push({
              id: `conqueror-tier:${subjectCode}:${tier.id}`,
              type: 'relic',
              title: `${subjectCode} ${tier.label} Level Conqueror`,
              subtitle: `Complete all five ${subjectCode} topic realms on ${tier.label} difficulty`,
              unlocked: tierScenarios.length === 5 && completedCount === 5,
              color: subjectCode === 'CP1' ? 'blue' : subjectCode === 'DS' ? 'green' : 'pink',
              artwork: `/images/rewards/conqueror-${subjectKey}.png`,
            });
          });
        });
        // Subject Conquerors are independent: each requires all 15 realms for that subject.
        (['CP1', 'DS', 'DBM'] as const).forEach((subjectCode) => {
          const subjectScenarios = GAME_SCENARIOS.filter((scenario) => scenario.subjectCode === subjectCode);
          const subjectCompleted = subjectScenarios.length === 15 && subjectScenarios.every((scenario) => {
            const suffix = scenario.difficultyTier === 'easy' ? 'struggling' : scenario.difficultyTier === 'intermediate' ? 'moderate' : 'confident';
            return Boolean((progress[`${scenario.id}::${suffix}`] || progress[scenario.id])?.completed);
          });
          options.push({
            id: `conqueror:${subjectCode}`,
            type: 'relic',
            title: `${subjectCode} Conqueror`,
            subtitle: 'Complete all 15 subject realms',
            unlocked: subjectCompleted,
            color: subjectCode === 'CP1' ? 'blue' : subjectCode === 'DS' ? 'green' : 'pink',
            artwork: `/images/rewards/conqueror-${subjectCode.toLowerCase()}.png`,
          });
        });
        options.push({ id: 'grand_champion', type: 'relic', title: 'SmartLearn Grand Champion', subtitle: 'Complete all 45 Adventure realms', unlocked: allCompleted, color: 'grand', artwork: '/images/rewards/grand-champion.png' });
        if (active) setRewardOptions(options);
      } catch (error) {
        console.error('Could not load equipment rewards:', error);
        if (active) setRewardMessage('Could not load rewards. Please try again.');
      }
    };
    void loadOptions();
    return () => { active = false; };
  }, [isEquipOpen, profileId]);

  const saveEquippedReward = async (type: 'badge' | 'relic' | 'level', id: string) => {
    if (!profileId || savingReward) return;
    setSavingReward(true);
    setRewardMessage('');
    const result = await updateStudentEquippedReward(profileId, type, id);
    if (result.success) {
      setSelectedReward({ type, id });
      setRewardMessage('Equipped successfully!');
      setIsEquipOpen(false);
    } else {
      setRewardMessage(result.message || 'Could not equip this reward.');
    }
    setSavingReward(false);
  };

  const getRewardArtwork = (type: string | null, id: string | null) => {
    if (!type || !id) return null;
    if (type === 'badge') return `/images/rewards/academic-${id.split(':')[1] || '100'}.png`;
    if (type === 'level') return `/images/rewards/level-${id.split(':')[1] || '2'}.png`;
    if (id === 'grand_champion') return '/images/rewards/grand-champion.png';
    if (id.startsWith('conqueror-tier:')) return `/images/rewards/conqueror-${id.split(':')[1].toLowerCase()}.png`;
    if (id.startsWith('conqueror:')) return `/images/rewards/conqueror-${id.split(':')[1].toLowerCase()}.png`;
    const scenario = GAME_SCENARIOS.find((item) => item.id === id);
    if (scenario) {
      const stage = scenario.difficultyTier === 'easy' ? 1 : scenario.difficultyTier === 'intermediate' ? 2 : 4;
      return `/images/rewards/relic-${scenario.subjectCode.toLowerCase()}-${stage}.png`;
    }
    return null;
  };
  const equippedArtwork = getRewardArtwork(selectedReward.type, selectedReward.id);

  const hotbarItems = [
    { name: 'HUB', icon: LayoutDashboard, href: '/student' },
    { name: 'QUESTS', icon: Compass, href: '/student/quests' },
    { name: 'BADGES', icon: Award, href: '/student/achievements' },
    { name: 'TOP', icon: Trophy, href: '/student/leaderboard' },
  ];

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Top Status Panel */}
      <div
        className="p-3 sm:p-4 relative"
        style={{
          background: 'linear-gradient(180deg, #2a1a0f 0%, #170d07 100%)',
          boxShadow:
            'inset 0 0 0 3px #59391f, inset 0 0 0 6px #150a04, 0 8px 24px rgba(0,0,0,0.7)',
          border: '2px solid #8c5b32',
        }}
      >
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Left: Character Portrait & Name */}
          <div className="flex items-center gap-3">
            {/* Character Slot Frame (Crisp Head-and-Shoulders Portrait) */}
            <div
              className="relative shrink-0 flex items-end justify-center cursor-pointer group overflow-hidden"
              onClick={() => setIsWardrobeOpen(true)}
              title="Click to Customize Character"
              style={{
                background: 'linear-gradient(180deg, #2d5a88 0%, #1d3a5c 58%, #142230 100%)',
                boxShadow: 'inset 0 0 0 2px #5c88b0, inset 0 0 10px rgba(0,0,0,0.65)',
                border: '2px solid #1a2733',
                width: 68,
                height: 54,
              }}
            >
              <img
                src="/images/character/wardrobe-plmun-bg.webp?v=2"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-40"
                style={{ imageRendering: 'pixelated' }}
              />
              {characterReady ? (
                <div className="relative z-10 w-full h-full pt-0.5">
                  <PixelCharacter config={characterConfig} variant="portrait" animate />
                </div>
              ) : (
                <div className="h-full w-full animate-pulse bg-sky-900/30" aria-label="Loading avatar" />
              )}
              <div className="absolute inset-0 z-20 bg-amber-400/0 group-hover:bg-amber-400/20 transition-colors flex items-center justify-center">
                <Shirt className="w-4 h-4 text-amber-300 opacity-0 group-hover:opacity-100 drop-shadow" />
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span
                  className="text-xs sm:text-sm text-yellow-300 font-bold"
                  style={{
                    fontFamily: "'Press Start 2P', monospace",
                    textShadow: '2px 2px 0 #120a04, 0 0 8px rgba(253,224,71,0.4)',
                  }}
                >
                  {userName}
                </span>
                <span
                  className="text-[8px] px-1.5 py-0.5 bg-amber-500 text-amber-950 font-extrabold"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  LVL {level}
                </span>
                <button type="button" onClick={() => { setRewardTab('badge'); setRewardMessage(''); setIsEquipOpen(true); }} className="inline-flex shrink-0 items-center gap-1.5 border border-amber-400/50 bg-[#211208] px-2 py-1 hover:bg-[#382010]" title="Equip an unlocked badge, relic, or level reward" aria-label="Open equipment showcase">
                  {equippedArtwork ? <img src={equippedArtwork} alt="" className="h-7 w-7 object-contain [image-rendering:pixelated]" /> : <Award className="h-4 w-4 text-amber-300" />}
                  <span className="text-[7px] font-bold leading-none tracking-wide text-amber-200">{selectedReward.id ? 'SHOWCASE' : 'EQUIP'}</span>
                </button>
              </div>

              {/* Prescribed Uniform Tag */}
              <div className="flex items-center gap-1.5 text-[9px] text-amber-200/80">
                <Shield className="w-3 h-3 text-emerald-400" />
                <span>PLMUN Official Prescribed Uniform</span>
                <button
                  onClick={() => setIsWardrobeOpen(true)}
                  className="text-[8px] text-amber-400 underline hover:text-yellow-300 ml-1"
                  style={{ fontFamily: "'Press Start 2P', monospace" }}
                >
                  [Customize Face/Skin]
                </button>
              </div>
            </div>
          </div>

          {/* Right: Adventure XP only. Health is omitted because it has no gameplay logic. */}
          <div className="flex flex-col gap-1 bg-[#140b05] p-2.5 border border-[#422614] min-w-[150px]">
            <div className="flex items-center justify-between text-[8px] text-sky-300 font-bold" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              <span>ADVENTURE XP</span>
              <span>{totalXp} XP</span>
            </div>
            <div className="flex items-center gap-1">
              {[...Array(numStars)].map((_, i) => (
                <svg
                  key={i}
                  width="12"
                  height="12"
                  viewBox="0 0 7 7"
                  className="drop-shadow-[0_2px_4px_rgba(56,189,248,0.6)]"
                  style={{ imageRendering: 'pixelated' }}
                >
                  <rect x="3" y="0" width="1" height="7" fill="#38bdf8" />
                  <rect x="0" y="3" width="7" height="1" fill="#38bdf8" />
                  <rect x="2" y="2" width="3" height="3" fill="#0284c7" />
                  <rect x="3" y="3" width="1" height="1" fill="#ffffff" />
                </svg>
              ))}
            </div>
          </div>
        </div>

        {/* Inventory Quickslots (Hotbar) */}
        <div className="mt-3 pt-3 border-t border-[#4a2e19] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span
              className="text-[7px] text-amber-400/60 uppercase mr-1 hidden sm:inline"
              style={{ fontFamily: "'Press Start 2P', monospace" }}
            >
              Hotbar:
            </span>
            {hotbarItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link key={item.name} href={item.href}>
                  <div
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 cursor-pointer transition-all ${
                      isActive
                        ? 'bg-[#5e3b1f] text-yellow-300'
                        : 'bg-[#211208] text-amber-200/60 hover:text-amber-100 hover:bg-[#382010]'
                    }`}
                    style={{
                      fontFamily: "'Press Start 2P', monospace",
                      fontSize: '8px',
                      boxShadow: isActive
                        ? 'inset 0 0 0 1px #fbbf24, 0 0 8px rgba(251,191,36,0.3)'
                        : 'inset 0 0 0 1px #3a2211',
                    }}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{item.name}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          <button
            onClick={() => setIsWardrobeOpen(true)}
            className="px-3 py-1.5 bg-gradient-to-b from-amber-400 to-amber-600 text-amber-950 font-bold text-[8px] uppercase tracking-wider flex items-center gap-1.5 shrink-0 hover:brightness-110 active:translate-y-0.5"
            style={{
              fontFamily: "'Press Start 2P', monospace",
              boxShadow: '0 2px 0 #78350f, inset 0 1px 0 #fef08a',
            }}
          >
            <Shirt className="w-3 h-3" />
            <span>Wardrobe</span>
          </button>
        </div>
      </div>

      {/* Reward equipment picker */}
      {isEquipOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-3 backdrop-blur-sm sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="equipment-showcase-title"
            className="flex h-[min(780px,88vh)] w-full max-w-4xl flex-col overflow-hidden border-2 border-amber-500/70 bg-[#100b08] shadow-[0_0_0_4px_#000,0_20px_60px_rgba(0,0,0,.7)]"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-900/70 bg-gradient-to-r from-[#2a1a0f] to-[#11100b] px-4 py-3">
              <div className="min-w-0">
                <h2 id="equipment-showcase-title" className="text-sm font-bold text-amber-100 sm:text-base">Equipment Showcase</h2>
                <p className="mt-1 text-[10px] text-emerald-300/70 sm:text-[11px]">Choose one unlocked reward to display beside your level.</p>
              </div>
              <button type="button" onClick={() => setIsEquipOpen(false)} className="shrink-0 p-2 text-amber-200 hover:bg-rose-900/60" aria-label="Close equipment picker"><X className="h-5 w-5" /></button>
            </header>

            <nav aria-label="Reward categories" className="grid shrink-0 grid-cols-3 gap-1.5 border-b border-emerald-900/60 bg-[#0b0a07] p-2 sm:gap-2 sm:p-3">
              {([{ id: 'badge', label: 'BADGES', icon: Award }, { id: 'relic', label: 'RELICS', icon: Gem }, { id: 'level', label: 'LEVEL REWARDS', icon: Trophy }] as const).map((tab) => {
                const Icon = tab.icon;
                const count = rewardOptions.filter((item) => item.type === tab.id && item.unlocked).length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRewardTab(tab.id)}
                    aria-pressed={rewardTab === tab.id}
                    className={`flex min-w-0 items-center justify-center gap-1 border px-1.5 py-2 text-[8px] font-bold tracking-wide transition-colors sm:gap-1.5 sm:px-2 sm:text-[10px] ${rewardTab === tab.id ? 'border-amber-400 bg-amber-500/15 text-amber-200' : 'border-emerald-900 bg-[#07150f] text-emerald-300/70 hover:border-emerald-500'}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                    <span className="truncate">{tab.label}</span>
                    <span className="shrink-0 opacity-70">({count})</span>
                  </button>
                );
              })}
            </nav>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
              {rewardMessage && <p role="status" className="mb-3 border border-rose-800/60 bg-rose-950/30 p-2 text-[10px] text-rose-200">{rewardMessage}</p>}
              {rewardOptions.filter((item) => item.type === rewardTab).length === 0 ? (
                <p className="py-10 text-center text-xs text-emerald-300/60">No rewards are available in this category yet.</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
                  {rewardOptions.filter((item) => item.type === rewardTab).map((item) => {
                    const isEquipped = selectedReward.type === item.type && selectedReward.id === item.id;
                    return (
                      <article
                        key={`${item.type}:${item.id}`}
                        className={`grid min-h-[112px] grid-cols-[76px_minmax(0,1fr)_auto] items-center gap-3 border p-2.5 sm:min-h-[120px] sm:p-3 ${item.unlocked ? 'border-amber-500/45 bg-[#1b160d]' : 'border-emerald-950 bg-[#07110d]'}`}
                      >
                        <div className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden border p-1 ${item.unlocked ? 'border-amber-400/45 bg-[#160d25]' : 'border-emerald-950 bg-[#090713]'}`}>
                          <img
                            src={item.artwork}
                            alt={`${item.title} artwork`}
                            className={`h-full w-full object-contain [image-rendering:pixelated] ${item.unlocked ? '' : 'grayscale opacity-45'}`}
                            loading="lazy"
                          />
                        </div>
                        <div className="min-w-0 self-center">
                          <p className={`break-words text-[11px] font-bold leading-snug sm:text-xs ${item.unlocked ? 'text-emerald-50' : 'text-emerald-100/55'}`}>{item.title}</p>
                          <p className="mt-1 break-words text-[9px] leading-snug text-emerald-400/75 sm:text-[10px]">{item.subtitle}</p>
                          <p className={`mt-1.5 text-[8px] font-semibold uppercase tracking-wide ${item.unlocked ? 'text-amber-300' : 'text-emerald-700'}`}>{item.unlocked ? (isEquipped ? 'Currently equipped' : 'Unlocked') : 'Locked'}</p>
                        </div>
                        {item.unlocked && (
                          <button
                            type="button"
                            disabled={savingReward || isEquipped}
                            onClick={() => void saveEquippedReward(item.type, item.id)}
                            className="min-w-[54px] shrink-0 border border-amber-500/60 bg-amber-500/15 px-2 py-2 text-[8px] font-bold tracking-wide text-amber-200 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {savingReward ? <Loader2 className="mx-auto h-3.5 w-3.5 animate-spin" /> : isEquipped ? <Check className="mx-auto h-3.5 w-3.5" /> : 'EQUIP'}
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-emerald-900/50 bg-[#0b0806] px-3 py-2.5 sm:px-4">
              <p className="text-[9px] text-emerald-400/70">Only one showcase item can be equipped at a time.</p>
              <button type="button" onClick={() => setIsEquipOpen(false)} className="shrink-0 border border-emerald-700/70 px-3 py-1.5 text-[9px] font-bold text-emerald-200 hover:bg-emerald-900/30">CLOSE</button>
            </footer>
          </section>
        </div>
      )}

      {isWardrobeOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative max-w-2xl w-full">
            <button
              onClick={() => setIsWardrobeOpen(false)}
              className="absolute -top-3 -right-3 z-10 p-1.5 bg-rose-600 text-white hover:bg-rose-700 transition-colors"
              style={{ boxShadow: '0 0 0 2px #000' }}
            >
              <X className="w-4 h-4" />
            </button>
            <CharacterCustomizer
              initial={characterConfig}
              onConfirm={(newConfig) => {
                if (onUpdateCharacter) onUpdateCharacter(newConfig);
                setIsWardrobeOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
