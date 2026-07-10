import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { UserStats } from './src/types';

const DB_FILE_PATH = path.join(process.cwd(), 'database.json');

export interface UserProfile {
  nickname: string;
  avatar: string;
  theme: string; // Active cosmetic theme
  unlockedAvatars: string[]; // List of unlocked avatars
  unlockedThemes: string[]; // List of unlocked themes
}

export interface CustomWordItem {
  word: string;
  category: string;
  hint: string;
}

export interface CustomWordList {
  id: string;
  name: string;
  description: string;
  words: CustomWordItem[];
  createdAt: number;
}

export interface UserRecord {
  id: string;
  username: string;
  passwordHash: string;
  stats: UserStats;
  unlockedAchievements: string[];
  customWordLists: CustomWordList[];
  profile: UserProfile;
  createdAt: number;
}

interface DatabaseSchema {
  users: { [username: string]: UserRecord };
}

// Default in-memory cache to make reads instantaneous
let dbCache: DatabaseSchema = { users: {} };

// Helper to load db with recovery options
function loadDatabase(): DatabaseSchema {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf8');
      dbCache = JSON.parse(raw);
    } else {
      dbCache = { users: {} };
      saveDatabaseSync();
    }
  } catch (e) {
    console.error('Failed to parse database.json, resetting cache', e);
    dbCache = { users: {} };
  }
  return dbCache;
}

// Synchronous safe write (used for init/fallback)
function saveDatabaseSync() {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(dbCache, null, 2), 'utf8');
  } catch (e) {
    console.error('Failed to write to database.json sync', e);
  }
}

// Asynchronous atomic write to prevent corruption
async function saveDatabaseAsync(): Promise<boolean> {
  try {
    const tempPath = `${DB_FILE_PATH}.tmp`;
    await fs.promises.writeFile(tempPath, JSON.stringify(dbCache, null, 2), 'utf8');
    await fs.promises.rename(tempPath, DB_FILE_PATH);
    return true;
  } catch (e) {
    console.error('Failed to write database.json atomic-async', e);
    return false;
  }
}

// Initialize database
loadDatabase();

// Cryptographic hash for passwords
export function hashPassword(password: string): string {
  const salt = 'arcade_hangman_secure_salt_v3';
  return crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha256').toString('hex');
}

// Database Actions
export const DB = {
  // Find a user by username (case-insensitive)
  findUser(username: string): UserRecord | null {
    const normalized = username.toLowerCase().trim();
    return dbCache.users[normalized] || null;
  },

  // Create a new user with default stats
  async createUser(username: string, passwordHash: string, initialStats?: UserStats): Promise<UserRecord> {
    const normalized = username.toLowerCase().trim();
    const defaultStats: UserStats = initialStats || {
      coins: 100,
      currentStreak: 0,
      highestStreak: 0,
      lastPlayedDate: null,
      streakFreezes: 0,
      xp: 0,
      totalSolved: 0,
      totalPlayed: 0,
      totalPlayTime: 0
    };

    const newRecord: UserRecord = {
      id: crypto.randomUUID(),
      username,
      passwordHash,
      stats: defaultStats,
      unlockedAchievements: [],
      customWordLists: [],
      profile: {
        nickname: username,
        avatar: '🎮',
        theme: 'classic',
        unlockedAvatars: ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'],
        unlockedThemes: ['classic']
      },
      createdAt: Date.now()
    };

    dbCache.users[normalized] = newRecord;
    await saveDatabaseAsync();
    return newRecord;
  },

  // Merge guest data safely with existing user data
  async mergeGuestData(username: string, guestStats?: UserStats, guestAchievements?: string[]): Promise<UserRecord | null> {
    const user = this.findUser(username);
    if (!user) return null;

    if (guestStats) {
      // Merge numerical statistics by sum or taking max where appropriate
      const guestCoinsEarned = Math.max(0, (guestStats.coins || 100) - 100);
      user.stats.coins = (user.stats.coins || 0) + guestCoinsEarned;
      user.stats.totalPlayed = (user.stats.totalPlayed || 0) + (guestStats.totalPlayed || 0);
      user.stats.totalSolved = (user.stats.totalSolved || 0) + (guestStats.totalSolved || 0);
      user.stats.totalPlayTime = (user.stats.totalPlayTime || 0) + (guestStats.totalPlayTime || 0);
      user.stats.xp = (user.stats.xp || 0) + (guestStats.xp || 0);
      user.stats.streakFreezes = (user.stats.streakFreezes || 0) + (guestStats.streakFreezes || 0);
      user.stats.currentStreak = Math.max(user.stats.currentStreak || 0, guestStats.currentStreak || 0);
      user.stats.highestStreak = Math.max(user.stats.highestStreak || 0, guestStats.highestStreak || 0);
      
      if (guestStats.lastPlayedDate && (!user.stats.lastPlayedDate || guestStats.lastPlayedDate > user.stats.lastPlayedDate)) {
        user.stats.lastPlayedDate = guestStats.lastPlayedDate;
      }
    }

    if (guestAchievements && Array.isArray(guestAchievements)) {
      user.unlockedAchievements = Array.from(new Set([...user.unlockedAchievements, ...guestAchievements]));
    }

    const normalized = username.toLowerCase().trim();
    dbCache.users[normalized] = user;
    await saveDatabaseAsync();
    return user;
  },

  // Sync / update user stats & achievements
  async syncUserData(
    username: string, 
    stats: UserStats, 
    unlockedAchievements: string[],
    profile: Partial<UserProfile>
  ): Promise<UserRecord | null> {
    const user = this.findUser(username);
    if (!user) return null;

    user.stats = { ...user.stats, ...stats };
    
    // Merge achievements safely (no duplicates)
    user.unlockedAchievements = Array.from(new Set([...user.unlockedAchievements, ...unlockedAchievements]));
    
    // Merge profile values
    user.profile = {
      ...user.profile,
      ...profile,
      unlockedAvatars: Array.from(new Set([...(user.profile.unlockedAvatars || []), ...(profile.unlockedAvatars || [])])),
      unlockedThemes: Array.from(new Set([...(user.profile.unlockedThemes || []), ...(profile.unlockedThemes || [])]))
    };

    const normalized = username.toLowerCase().trim();
    dbCache.users[normalized] = user;
    await saveDatabaseAsync();
    return user;
  },

  // Save a custom word list
  async saveWordList(username: string, list: Omit<CustomWordList, 'id' | 'createdAt'> & { id?: string }): Promise<CustomWordList | null> {
    const user = this.findUser(username);
    if (!user) return null;

    const listId = list.id || crypto.randomUUID();
    const newList: CustomWordList = {
      id: listId,
      name: list.name,
      description: list.description || 'My Custom List',
      words: list.words,
      createdAt: Date.now()
    };

    // Remove if already exists, then push
    user.customWordLists = user.customWordLists.filter(l => l.id !== listId);
    user.customWordLists.push(newList);

    const normalized = username.toLowerCase().trim();
    dbCache.users[normalized] = user;
    await saveDatabaseAsync();
    return newList;
  },

  // Delete a custom word list
  async deleteWordList(username: string, listId: string): Promise<boolean> {
    const user = this.findUser(username);
    if (!user) return false;

    const originalLength = user.customWordLists.length;
    user.customWordLists = user.customWordLists.filter(l => l.id !== listId);

    if (user.customWordLists.length !== originalLength) {
      const normalized = username.toLowerCase().trim();
      dbCache.users[normalized] = user;
      await saveDatabaseAsync();
      return true;
    }
    return false;
  }
};
