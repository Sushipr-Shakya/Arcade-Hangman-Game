import { UserStats } from '../types';

export interface FrontendUserProfile {
  nickname: string;
  avatar: string;
  theme: string;
  unlockedAvatars: string[];
  unlockedThemes: string[];
}

export interface FrontendCustomWordItem {
  word: string;
  category: string;
  hint: string;
}

export interface FrontendCustomWordList {
  id: string;
  name: string;
  description: string;
  words: FrontendCustomWordItem[];
}

export interface UserSession {
  id: string;
  username: string;
  stats: UserStats;
  unlockedAchievements: string[];
  customWordLists: FrontendCustomWordList[];
  profile: FrontendUserProfile;
}

const SESSION_KEY = 'arcade_hangman_session_v1';

export const AuthService = {
  // Get active session from local storage
  getSession(): UserSession | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  // Set active session in local storage
  setSession(session: UserSession | null) {
    try {
      if (session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {
      console.error('Failed to write session storage', e);
    }
  },

  // Register a new user and merge guest progress if applicable
  async register(username: string, password: string, guestStats?: UserStats, guestAchievements?: string[]): Promise<UserSession> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, guestStats, guestAchievements })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to register account');
    }

    this.setSession(data.user);
    return data.user;
  },

  // Login
  async login(username: string, password: string, guestStats?: UserStats, guestAchievements?: string[]): Promise<UserSession> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, guestStats, guestAchievements })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Invalid login details');
    }

    this.setSession(data.user);
    return data.user;
  },

  // Logout
  logout() {
    this.setSession(null);
  },

  // Sync client-side stats/achievements to server
  async sync(username: string, stats: UserStats, unlockedAchievements: string[], profile: Partial<FrontendUserProfile>): Promise<UserSession> {
    const res = await fetch('/api/auth/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, stats, unlockedAchievements, profile })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to sync progress');
    }

    this.setSession(data.user);
    return data.user;
  },

  // Save/Create a custom word list
  async saveWordList(username: string, list: Omit<FrontendCustomWordList, 'id'> & { id?: string }): Promise<FrontendCustomWordList> {
    const res = await fetch('/api/wordlists/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, ...list })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to save word list');
    }

    // Refresh the local session data
    const session = this.getSession();
    if (session) {
      session.customWordLists = session.customWordLists.filter(l => l.id !== data.list.id);
      session.customWordLists.push(data.list);
      this.setSession(session);
    }

    return data.list;
  },

  // Delete a custom word list
  async deleteWordList(username: string, listId: string): Promise<void> {
    const res = await fetch('/api/wordlists/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, listId })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to delete word list');
    }

    // Refresh the local session data
    const session = this.getSession();
    if (session) {
      session.customWordLists = session.customWordLists.filter(l => l.id !== listId);
      this.setSession(session);
    }
  }
};
