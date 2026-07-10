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

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  timestamp: number;
}

interface DatabaseSchema {
  users: { [username: string]: UserRecord };
  messages?: ContactMessageRecord[];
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

  // Create a new user
  async createUser(username: string, passwordHash: string): Promise<UserRecord> {
    const normalized = username.toLowerCase().trim();
    const defaultStats: UserStats = {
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
  },

  // Save contact/feedback message
  async addContactMessage(name: string, email: string, subject: string, message: string): Promise<boolean> {
    if (!dbCache.messages) {
      dbCache.messages = [];
    }
    dbCache.messages.push({
      id: crypto.randomUUID(),
      name,
      email,
      subject,
      message,
      timestamp: Date.now()
    });
    return await saveDatabaseAsync();
  }
};
