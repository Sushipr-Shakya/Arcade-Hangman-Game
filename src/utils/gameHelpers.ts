import { UserStats, Achievement } from '../types';
import { ACHIEVEMENTS, evaluateAchievements } from '../data/achievements';
import { playSparkleSound } from './audio';
import { getUserStats, saveUserStats } from './statsManager';

function generateUUID(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export function getActivePlayerId(): string {
  try {
    const activeUser = sessionStorage.getItem('hangy_active_session');
    if (activeUser) {
      const sessionRaw = localStorage.getItem(`hangy_user_${activeUser}`);
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (session && session.id) {
          return session.id;
        }
      }
    }
  } catch (e) {}

  let guestId = localStorage.getItem('arcade_player_id');
  if (!guestId) {
    guestId = 'guest_' + generateUUID();
    localStorage.setItem('arcade_player_id', guestId);
  }
  return guestId;
}

export function getStatsKey(): string {
  const pId = getActivePlayerId();
  if (!pId || pId.startsWith('guest_') || pId === 'guest') {
    return 'hangy_arcade_user_guest';
  }
  return `hangy_arcade_user_${pId}`;
}

export function getAchievementsKey(): string {
  const pId = getActivePlayerId();
  if (!pId || pId.startsWith('guest_') || pId === 'guest') {
    return 'arcadeHangmanAchievements_guest';
  }
  return `arcadeHangmanAchievements_${pId}`;
}

const DEFAULT_STATS: UserStats = {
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

export function getStats(): UserStats {
  const pId = getActivePlayerId();
  const expectedOwnerId = (!pId || pId.startsWith('guest_') || pId === 'guest') ? 'guest' : pId;
  return getUserStats(expectedOwnerId);
}

export function saveStats(stats: UserStats) {
  const pId = getActivePlayerId();
  const expectedOwnerId = (!pId || pId.startsWith('guest_') || pId === 'guest') ? 'guest' : pId;
  saveUserStats(expectedOwnerId, stats);
}

export function getUnlockedAchievements(): string[] {
  const key = getAchievementsKey();
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
}

export function saveUnlockedAchievements(ids: string[]) {
  const key = getAchievementsKey();
  try {
    localStorage.setItem(key, JSON.stringify(ids));
  } catch (e) {
    console.error('Failed to save achievements', e);
  }
}

// Calculate level based on total cumulative XP
// Level 1: 0 - 99 XP
// Level 2: 100 - 299 XP
// Level 3: 300 - 599 XP
// Level 4: 600 - 999 XP
// Level 5: 1000 - 1499 XP (requires 500 more per level)
export function calculateLevelAndProgress(xp: number): { level: number; nextLevelXp: number; progressPercentage: number; currentLevelMinXp: number } {
  let level = 1;
  let currentMin = 0;
  let nextMax = 100;

  while (xp >= nextMax) {
    level++;
    currentMin = nextMax;
    nextMax = currentMin + (level * 100);
  }

  const range = nextMax - currentMin;
  const earnedInRange = xp - currentMin;
  const progressPercentage = Math.min(Math.max((earnedInRange / range) * 100, 0), 100);

  return {
    level,
    nextLevelXp: nextMax,
    progressPercentage,
    currentLevelMinXp: currentMin
  };
}

// Process word complete (Win)
export function recordWin(
  word: string, 
  category: string, 
  mistakes: number, 
  timeSpent: number, 
  mode: 'classic' | 'daily' | 'time-attack',
  currentScore?: number, // for time attack
  onUnlock?: (achievement: Achievement) => void
) {
  const stats = getStats();
  const unlocked = getUnlockedAchievements();

  // 1. Update basic fields
  stats.totalSolved += 1;
  stats.totalPlayed += 1;
  stats.totalPlayTime = (stats.totalPlayTime || 0) + timeSpent;

  // Streak calculations
  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toLocaleDateString('en-CA');

  if (mode === 'daily' || mode === 'classic') {
    if (stats.lastPlayedDate === yesterdayStr) {
      stats.currentStreak += 1;
    } else if (stats.lastPlayedDate === todayStr) {
      // Already played today, maintain streak
    } else {
      // Streak broken, but check if we have streak freeze
      stats.currentStreak = 1;
    }
    stats.lastPlayedDate = todayStr;
  }

  if (stats.currentStreak > stats.highestStreak) {
    stats.highestStreak = stats.currentStreak;
  }

  // Calculate coins & XP rewards
  // Base reward: 15 coins, +5 for 0 mistakes, +10 for Hardcore category
  let coinsEarned = 15;
  let xpEarned = 50;

  if (mistakes === 0) {
    coinsEarned += 10;
    xpEarned += 25;
  } else if (mistakes === 1) {
    coinsEarned += 5;
    xpEarned += 15;
  }

  if (category === 'Hardcore') {
    coinsEarned += 15;
    xpEarned += 30;
  } else if (category === 'Mythology') {
    coinsEarned += 5;
    xpEarned += 10;
  }

  if (mode === 'time-attack') {
    // Time attack multiplies score
    const extra = Math.floor((currentScore ?? 0) / 10);
    coinsEarned = 10 + extra;
    xpEarned = 30 + extra;
  }

  stats.coins += coinsEarned;
  stats.xp += xpEarned;

  saveStats(stats);

  // Evaluate achievements
  const mockGameState = { guessedLetters: word.split('') }; // simple simulation
  const action = {
    type: 'WIN_GAME',
    payload: { word, category, mistakes, timeSpent, mode, score: currentScore }
  };
  const newAchievements = evaluateAchievements(stats, mockGameState, unlocked, action);

  if (newAchievements.length > 0) {
    const combined = [...unlocked, ...newAchievements];
    saveUnlockedAchievements(combined);
    newAchievements.forEach(id => {
      const achObj = ACHIEVEMENTS.find(a => a.id === id);
      if (achObj && onUnlock) {
        onUnlock(achObj);
      }
    });
  }

  return { coinsEarned, xpEarned, newAchievements };
}

// Process word incomplete (Loss)
export function recordLoss(
  word: string, 
  guessedLetters: string[], 
  timeSpent: number,
  mode: 'classic' | 'daily' | 'time-attack',
  onUnlock?: (achievement: Achievement) => void
) {
  const stats = getStats();
  const unlocked = getUnlockedAchievements();

  stats.totalPlayed += 1;
  stats.totalPlayTime = (stats.totalPlayTime || 0) + timeSpent;
  
  // Streak check
  const todayStr = new Date().toLocaleDateString('en-CA');
  const yesterdayStr = new Date(Date.now() - 86400000).toLocaleDateString('en-CA');

  // Daily mode loss might break streak, check if they have freeze
  if (mode === 'daily') {
    if (stats.lastPlayedDate !== todayStr && stats.lastPlayedDate !== yesterdayStr) {
      if (stats.streakFreezes > 0) {
        stats.streakFreezes -= 1;
        playSparkleSound();
        const actionUse = { type: 'USE_STREAK_FREEZE' };
        const savedAchievements = evaluateAchievements(stats, null, unlocked, actionUse);
        if (savedAchievements.length > 0) {
          const combined = [...unlocked, ...savedAchievements];
          saveUnlockedAchievements(combined);
          savedAchievements.forEach(id => {
            const achObj = ACHIEVEMENTS.find(a => a.id === id);
            if (achObj && onUnlock) onUnlock(achObj);
          });
        }
      } else {
        stats.currentStreak = 0;
      }
    }
  }

  // Small pity rewards
  const coinsEarned = 2;
  const xpEarned = 10;
  stats.coins += coinsEarned;
  stats.xp += xpEarned;

  saveStats(stats);

  const action = {
    type: 'LOSE_GAME',
    payload: { word, guessed: guessedLetters, timeSpent, mode }
  };
  const newAchievements = evaluateAchievements(stats, null, unlocked, action);

  if (newAchievements.length > 0) {
    const combined = [...unlocked, ...newAchievements];
    saveUnlockedAchievements(combined);
    newAchievements.forEach(id => {
      const achObj = ACHIEVEMENTS.find(a => a.id === id);
      if (achObj && onUnlock) {
        onUnlock(achObj);
      }
    });
  }

  return { coinsEarned, xpEarned, newAchievements };
}

// Trigger buy streak freeze
export function buyStreakFreeze(onUnlock?: (achievement: Achievement) => void): boolean {
  const stats = getStats();
  const unlocked = getUnlockedAchievements();

  if (stats.coins >= 150) {
    stats.coins -= 150;
    stats.streakFreezes += 1;
    saveStats(stats);

    playSparkleSound();

    const action = { type: 'BUY_STREAK_FREEZE' };
    const newAchievements = evaluateAchievements(stats, null, unlocked, action);

    if (newAchievements.length > 0) {
      const combined = [...unlocked, ...newAchievements];
      saveUnlockedAchievements(combined);
      newAchievements.forEach(id => {
        const achObj = ACHIEVEMENTS.find(a => a.id === id);
        if (achObj && onUnlock) {
          onUnlock(achObj);
        }
      });
    }
    return true;
  }
  return false;
}

// Process standard trigger of custom achievements
export function triggerCustomAchievement(id: string, onUnlock?: (achievement: Achievement) => void) {
  const stats = getStats();
  const unlocked = getUnlockedAchievements();

  if (!unlocked.includes(id)) {
    const combined = [...unlocked, id];
    saveUnlockedAchievements(combined);
    const achObj = ACHIEVEMENTS.find(a => a.id === id);
    if (achObj && onUnlock) {
      onUnlock(achObj);
    }
  }
}

// Encryption for secret words in referral links
export function encryptSecretChallenge(word: string, category: string, hint: string): string {
  try {
    const payload = JSON.stringify({ word: word.toUpperCase(), category, hint });
    return btoa(unescape(encodeURIComponent(payload)));
  } catch (e) {
    console.error('Failed to encrypt secret challenge', e);
    return '';
  }
}

// Decryption for secret words in referral links
export function decryptSecretChallenge(encrypted: string): { word: string; category: string; hint: string } | null {
  try {
    const decoded = decodeURIComponent(escape(atob(encrypted)));
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed.word === 'string') {
      return {
        word: parsed.word.toUpperCase(),
        category: parsed.category || 'Custom Challenge',
        hint: parsed.hint || 'No hint provided!'
      };
    }
    return null;
  } catch (e) {
    console.error('Failed to decrypt secret challenge', e);
    return null;
  }
}
