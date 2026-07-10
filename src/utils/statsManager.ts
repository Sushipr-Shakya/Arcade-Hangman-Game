import { UserStats } from '../types';

const DEFAULT_STATS: UserStats = {
  ownerId: 'guest',
  coins: 0,
  currentStreak: 0,
  highestStreak: 0,
  lastPlayedDate: null,
  streakFreezes: 0,
  xp: 0,
  totalSolved: 0,
  totalPlayed: 0,
  totalPlayTime: 0
};

export function getUserStats(userId: string): UserStats {
  const safeId = userId || 'guest';
  const key = 'arcadeStats_' + safeId;
  try {
    const cached = localStorage.getItem(key);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed) {
        return {
          ...DEFAULT_STATS,
          ...parsed,
          ownerId: safeId
        };
      }
    }
  } catch (e) {
    console.error('Failed to read stats for user ' + safeId, e);
  }
  return {
    ...DEFAULT_STATS,
    ownerId: safeId
  };
}

export function saveUserStats(userId: string, stats: UserStats) {
  const safeId = userId || 'guest';
  const key = 'arcadeStats_' + safeId;
  try {
    const statsWithOwner = {
      ...stats,
      ownerId: safeId
    };
    localStorage.setItem(key, JSON.stringify(statsWithOwner));
  } catch (e) {
    console.error('Failed to save stats for user ' + safeId, e);
  }
}
