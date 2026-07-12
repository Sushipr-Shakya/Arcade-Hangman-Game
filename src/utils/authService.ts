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

const ACTIVE_SESSION_KEY = 'hangy_active_session';

export function normalizeUsername(u: string): string {
  if (!u) return '';
  return u.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export const AuthService = {
  // Get active session from session storage
  getSession(): UserSession | null {
    try {
      const activeUser = sessionStorage.getItem(ACTIVE_SESSION_KEY);
      if (!activeUser) return null;
      const key = `HANGY_PERMA_STORAGE_${normalizeUsername(activeUser)}`;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  // Set active session in session storage
  setSession(session: UserSession | null) {
    try {
      if (session) {
        const norm = normalizeUsername(session.username);
        sessionStorage.setItem(ACTIVE_SESSION_KEY, norm);
        const key = `HANGY_PERMA_STORAGE_${norm}`;
        localStorage.setItem(key, JSON.stringify(session));
      } else {
        sessionStorage.removeItem(ACTIVE_SESSION_KEY);
      }
    } catch (e) {
      console.error('Failed to write session storage', e);
    }
  },

  // Register a new user
  async register(username: string, password: string): Promise<UserSession> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const rawText = await res.text();
    let data: any = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (e) {
      console.error('Failed to parse register response', e);
      throw new Error('Server returned an invalid response. Please try again.');
    }

    if (!res.ok) {
      throw new Error(data.error || 'Failed to register account');
    }

    this.setSession(data.user);
    return data.user;
  },

  // Login
  async login(username: string, password: string): Promise<UserSession> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    const rawText = await res.text();
    let data: any = {};
    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (e) {
      console.error('Failed to parse login response', e);
      throw new Error('Server returned an invalid response. Please try again.');
    }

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

  // Sync client-side stats/achievements entirely inside localStorage (decoupled from server)
  async sync(username: string, stats: UserStats, unlockedAchievements: string[], profile: Partial<FrontendUserProfile>): Promise<UserSession> {
    const session = this.getSession();
    if (session) {
      session.stats = stats;
      session.unlockedAchievements = unlockedAchievements;
      session.profile = {
        ...session.profile,
        ...profile
      };
      this.setSession(session);
      return session;
    }
    throw new Error('No active session found to sync.');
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
