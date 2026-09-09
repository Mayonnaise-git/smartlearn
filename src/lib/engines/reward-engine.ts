import { XP_LEVELS } from '../constants';
import { Badge, XpLevel } from '@/types';

export interface StudentStatsForBadges {
  totalXp: number;
  subjectXp: Record<string, number>; // e.g. { CP1: 520, DS: 300 }
  completedQuestCount: number;
  subjectCompletedQuests: Record<string, number>;
  currentStreak: number;
  averageScore: number;
  gradedQuestCount: number;
  guildQuestCount?: number;
}

export class RewardEngine {
  /**
   * Rule 1: Calculate XP earned from a graded submission
   * Formula: (score / max_score) * xp_reward
   */
  static calculateXpAward(score: number, maxScore: number, xpReward: number): number {
    if (maxScore <= 0 || score <= 0) return 0;
    const ratio = Math.min(1, Math.max(0, score / maxScore));
    return Math.round(ratio * xpReward);
  }

  /**
   * Rule 2: Calculate daily streak progression
   * - If last active yesterday: increment streak
   * - If last active today: skip (maintain current streak)
   * - If last active before yesterday: reset to 1
   */
  static updateStreak(
    lastActivityDate: string | null,
    currentStreak: number,
    longestStreak: number
  ): {
    currentStreak: number;
    longestStreak: number;
    lastActivityDate: string;
    isNewDay: boolean;
  } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    if (!lastActivityDate) {
      return {
        currentStreak: 1,
        longestStreak: Math.max(1, longestStreak),
        lastActivityDate: todayStr,
        isNewDay: true,
      };
    }

    const lastDate = new Date(lastActivityDate);
    lastDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // Activity occurred today, preserve streak
      return {
        currentStreak,
        longestStreak,
        lastActivityDate: todayStr,
        isNewDay: false,
      };
    } else if (diffDays === 1) {
      // Activity is consecutive yesterday -> today
      const newStreak = currentStreak + 1;
      return {
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, longestStreak),
        lastActivityDate: todayStr,
        isNewDay: true,
      };
    } else {
      // Streak broken, reset to 1
      return {
        currentStreak: 1,
        longestStreak,
        lastActivityDate: todayStr,
        isNewDay: true,
      };
    }
  }

  /**
   * Rule 3: Evaluate all unearned badges against student metrics
   */
  static evaluateBadges(
    allBadges: Badge[],
    earnedBadgeIds: Set<string>,
    stats: StudentStatsForBadges
  ): Badge[] {
    const newlyEarned: Badge[] = [];

    for (const badge of allBadges) {
      if (earnedBadgeIds.has(badge.id)) continue;

      const rule = badge.rule_json;
      let qualifies = false;

      switch (rule.type) {
        case 'quest_count':
          if (rule.subject_code) {
            const countInSub = stats.subjectCompletedQuests[rule.subject_code] || 0;
            qualifies = countInSub >= (rule.count || 1);
          } else {
            qualifies = stats.completedQuestCount >= (rule.count || 1);
          }
          break;

        case 'streak':
          qualifies = stats.currentStreak >= (rule.days || 1);
          break;

        case 'avg_score':
          if (stats.gradedQuestCount >= (rule.min_quests || 3)) {
            qualifies = stats.averageScore >= (rule.min_avg || 90);
          }
          break;

        case 'total_xp':
          if (rule.subject_code) {
            const xpInSub = stats.subjectXp[rule.subject_code] || 0;
            qualifies = xpInSub >= (rule.min_xp || 100);
          } else {
            qualifies = stats.totalXp >= (rule.min_xp || 100);
          }
          break;

        default:
          qualifies = false;
      }

      if (qualifies) {
        newlyEarned.push(badge);
      }
    }

    return newlyEarned;
  }

  /**
   * Rule 4: Calculate Level based on cumulative XP
   */
  static calculateLevel(totalXp: number): XpLevel {
    for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
      if (totalXp >= XP_LEVELS[i].min_xp) {
        return XP_LEVELS[i];
      }
    }
    return XP_LEVELS[0];
  }
}
