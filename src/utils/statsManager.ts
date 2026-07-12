import { UserStats } from '../types';
import { saveUserStatsToCloud } from '../services/backendApi';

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

// Normalize username: trim, uppercase, remove non-alphanumeric characters
export function normalizeUsername(u: string): string {
  if (!u) return '';
  return u.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export const PersistenceManager = {
  getStorageKey(username: string): string {
    const norm = normalizeUsername(username);
    return `HANGY_PERMA_STORAGE_${norm}`;
  },

  loadStats(username: string): UserStats {
    if (!username || username === 'guest') {
      try {
        const cached = localStorage.getItem('hangy_stats_guest');
        if (cached) {
          return { ...DEFAULT_STATS, ...JSON.parse(cached), ownerId: 'guest' };
        }
      } catch (e) {}
      return { ...DEFAULT_STATS, ownerId: 'guest' };
    }

    const key = this.getStorageKey(username);
    try {
      const cached = localStorage.getItem(key);
      if (cached) {
        const parsed = JSON.parse(cached);
        // Safely extract stats field if it is a full profile session, or fallback to the direct object
        const statsObj = parsed?.stats || parsed;
        if (statsObj) {
          return {
            ...DEFAULT_STATS,
            ...statsObj,
            ownerId: username
          };
        }
      }
    } catch (e) {
      console.error('[PersistenceManager] Failed to load stats for ' + username, e);
    }
    return {
      ...DEFAULT_STATS,
      ownerId: username
    };
  },

  saveStats(username: string, stats: UserStats) {
    if (!username || username === 'guest') {
      try {
        localStorage.setItem('hangy_stats_guest', JSON.stringify(stats));
      } catch (e) {}
      return;
    }

    const key = this.getStorageKey(username);
    try {
      const cached = localStorage.getItem(key);
      const profile = cached ? JSON.parse(cached) : {};
      profile.stats = {
        ...DEFAULT_STATS,
        ...(profile.stats || {}),
        ...stats,
        ownerId: username
      };
      profile.username = username;
      localStorage.setItem(key, JSON.stringify(profile));
    } catch (e) {
      console.error('[PersistenceManager] Failed to save stats for ' + username, e);
    }
  }
};

export const PlayerStorageManager = {
  getStatsKey(userId: string): string {
    const safeId = userId || 'guest';
    return `hangy_arcade_user_${safeId}`;
  },

  getUserStats(userId: string): UserStats {
    // Forward to PersistenceManager for unified storage under HANGY_PERMA_STORAGE
    return PersistenceManager.loadStats(userId);
  },

  saveUserStats(userId: string, stats: UserStats) {
    PersistenceManager.saveStats(userId, stats);
  }
};

export function getUserStats(userId: string): UserStats {
  return PlayerStorageManager.getUserStats(userId);
}

export function saveUserStats(userId: string, stats: UserStats) {
  PlayerStorageManager.saveUserStats(userId, stats);
}


