import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { XP_LEVELS } from './constants';
import { XpLevel } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getLevelFromXp(totalXp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  let currentLevelObj: XpLevel = XP_LEVELS[0];
  let nextLevelObj: XpLevel | undefined = XP_LEVELS[1];

  for (let i = XP_LEVELS.length - 1; i >= 0; i--) {
    if (totalXp >= XP_LEVELS[i].min_xp) {
      currentLevelObj = XP_LEVELS[i];
      nextLevelObj = XP_LEVELS[i + 1];
      break;
    }
  }

  const currentLevelXp = currentLevelObj.min_xp;
  const nextLevelXp = nextLevelObj ? nextLevelObj.min_xp : currentLevelObj.min_xp * 1.5;
  const xpInCurrentLevel = totalXp - currentLevelXp;
  const xpNeededForNext = nextLevelXp - currentLevelXp;
  const progressPercent = nextLevelObj 
    ? Math.min(100, Math.max(0, Math.round((xpInCurrentLevel / xpNeededForNext) * 100)))
    : 100;

  return {
    level: currentLevelObj.level,
    title: currentLevelObj.title,
    currentLevelXp,
    nextLevelXp,
    progressPercent,
  };
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
