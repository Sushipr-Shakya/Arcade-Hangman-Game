import { UserStats } from '../types';

// Normalization helper
function getNormalizedKey(userId: string): string {
  const norm = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return `HANGY_PERMA_STORAGE_${norm}`;
}

// Debounce & Queue Variables
let saveTimeout: any = null;
let pendingSaveResolves: ((val: boolean) => void)[] = [];
let pendingUserData: { [userId: string]: any } = {};

export async function fetchUserDataFromCloud(userId: string): Promise<any | null> {
  const normKey = getNormalizedKey(userId);
  const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Block GET requests if a save execution happened in the last 2 seconds
  const lastWrite = (window as any).lastCloudWriteTime || 0;
  if (Date.now() - lastWrite < 2000) {
    console.log('[Cloud API] fetchUserDataFromCloud blocked due to recent active write window');
    // Fallback to local storage mirror immediately
    try {
      const localCached = localStorage.getItem(normKey);
      if (localCached) {
        return JSON.parse(localCached);
      }
    } catch (err) {}
    return null;
  }

  try {
    const response = await fetch(`/api/sync?userId=${encodeURIComponent(normalizedId)}`);
    if (!response.ok) {
      throw new Error('Server responded with error');
    }
    const result = await response.json();
    if (result.success && result.data) {
      // Reconcile and save locally
      localStorage.setItem(normKey, JSON.stringify(result.data));
      return result.data;
    }
  } catch (e) {
    console.warn('[Cloud API] fetchUserDataFromCloud failed, attempting local fallback:', e);
  }

  // Fallback to local storage mirror
  try {
    const localCached = localStorage.getItem(normKey);
    if (localCached) {
      return JSON.parse(localCached);
    }
  } catch (err) {
    console.error('[Cloud API] Local fallback recovery failed:', err);
  }

  return null;
}

export async function saveUserDataToCloud(userId: string, userData: any): Promise<boolean> {
  const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const normKey = getNormalizedKey(userId);

  // Set active write time immediately to block GET requests
  (window as any).lastCloudWriteTime = Date.now();

  // 1. Optimistic Local Storage update for instant UI feedback and offline protection
  try {
    const existingRaw = localStorage.getItem(normKey);
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    
    const merged = {
      ...existing,
      ...userData,
      stats: {
        ...(existing.stats || {}),
        ...(userData.stats || {}),
        // Ensure we keep the max local values
        totalPlayed: Math.max(Number(existing.stats?.totalPlayed) || 0, Number(userData.stats?.totalPlayed) || 0),
        wordsSolved: Math.max(Number(existing.stats?.wordsSolved) || 0, Number(userData.stats?.wordsSolved) || 0),
        totalPlayTime: Math.max(Number(existing.stats?.totalPlayTime) || 0, Number(userData.stats?.totalPlayTime) || 0),
        currentStreak: Math.max(Number(existing.stats?.currentStreak) || 0, Number(userData.stats?.currentStreak) || 0),
        highestStreak: Math.max(Number(existing.stats?.highestStreak) || 0, Number(userData.stats?.highestStreak) || 0),
        coins: Math.max(Number(existing.stats?.coins) || 0, Number(userData.stats?.coins) || 0),
        xp: Math.max(Number(existing.stats?.xp) || 0, Number(userData.stats?.xp) || 0),
        streakFreezes: Math.max(Number(existing.stats?.streakFreezes) || 0, Number(userData.stats?.streakFreezes) || 0),
        totalSolved: Math.max(Number(existing.stats?.totalSolved) || 0, Number(userData.stats?.totalSolved) || 0)
      },
      profile: {
        ...(existing.profile || {}),
        ...(userData.profile || {})
      }
    };
    localStorage.setItem(normKey, JSON.stringify(merged));
  } catch (e) {
    console.error('[Cloud API] Instant local mirror failed:', e);
  }

  // 2. Queue and merge the pending backend upload
  pendingUserData[normalizedId] = {
    ...(pendingUserData[normalizedId] || {}),
    ...userData,
    stats: {
      ...(pendingUserData[normalizedId]?.stats || {}),
      ...(userData.stats || {})
    },
    profile: {
      ...(pendingUserData[normalizedId]?.profile || {}),
      ...(userData.profile || {})
    }
  };

  // 3. Debounce the cloud KV save operation (750ms window to batch rapid updates)
  return new Promise((resolve) => {
    pendingSaveResolves.push(resolve);

    if (saveTimeout) {
      clearTimeout(saveTimeout);
    }

    saveTimeout = setTimeout(async () => {
      saveTimeout = null;
      const currentResolves = [...pendingSaveResolves];
      pendingSaveResolves = [];

      const clientState = pendingUserData[normalizedId];
      delete pendingUserData[normalizedId];

      // Update active write time again right before execution
      (window as any).lastCloudWriteTime = Date.now();

      try {
        const response = await fetch('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            userId: normalizedId,
            clientState,
            timestamp: Date.now()
          })
        });

        // Set last cloud write time again after request triggers
        (window as any).lastCloudWriteTime = Date.now();

        if (!response.ok) {
          throw new Error('Cloud sync request failed');
        }

        const result = await response.json();
        if (result.success && result.data) {
          // Reconcile/update local mirror safely, protecting newer local changes
          const currentLocalRaw = localStorage.getItem(normKey);
          const currentLocal = currentLocalRaw ? JSON.parse(currentLocalRaw) : {};
          
          const reconciled = {
            ...result.data,
            stats: {
              ...(result.data.stats || {}),
              ...(currentLocal.stats || {}),
              totalPlayed: Math.max(Number(result.data.stats?.totalPlayed) || 0, Number(currentLocal.stats?.totalPlayed) || 0),
              wordsSolved: Math.max(Number(result.data.stats?.wordsSolved) || 0, Number(currentLocal.stats?.wordsSolved) || 0),
              totalPlayTime: Math.max(Number(result.data.stats?.totalPlayTime) || 0, Number(currentLocal.stats?.totalPlayTime) || 0),
              currentStreak: Math.max(Number(result.data.stats?.currentStreak) || 0, Number(currentLocal.stats?.currentStreak) || 0),
              highestStreak: Math.max(Number(result.data.stats?.highestStreak) || 0, Number(currentLocal.stats?.highestStreak) || 0),
              coins: Math.max(Number(result.data.stats?.coins) || 0, Number(currentLocal.stats?.coins) || 0),
              xp: Math.max(Number(result.data.stats?.xp) || 0, Number(currentLocal.stats?.xp) || 0),
              streakFreezes: Math.max(Number(result.data.stats?.streakFreezes) || 0, Number(currentLocal.stats?.streakFreezes) || 0),
              totalSolved: Math.max(Number(result.data.stats?.totalSolved) || 0, Number(currentLocal.stats?.totalSolved) || 0)
            },
            unlockedAchievements: Array.from(new Set([
              ...(result.data.unlockedAchievements || []),
              ...(currentLocal.unlockedAchievements || [])
            ])),
            customWordLists: result.data.customWordLists || currentLocal.customWordLists || []
          };
          localStorage.setItem(normKey, JSON.stringify(reconciled));
        }

        currentResolves.forEach(res => res(true));
      } catch (err) {
        console.warn('[Cloud API] saveUserDataToCloud background sync failed, offline fallback preserved:', err);
        currentResolves.forEach(res => res(true));
      }
    }, 750);
  });
}

// Stats wrappers for backward compatibility
export async function fetchUserStatsFromCloud(userId: string): Promise<UserStats | null> {
  const data = await fetchUserDataFromCloud(userId);
  if (!data) return null;
  return data.stats || data;
}

export async function saveUserStatsToCloud(userId: string, stats: UserStats): Promise<boolean> {
  const normKey = getNormalizedKey(userId);
  try {
    const cached = localStorage.getItem(normKey);
    const profile = cached ? JSON.parse(cached) : {};
    profile.stats = stats;
    profile.username = userId;
    return saveUserDataToCloud(userId, profile);
  } catch (e) {
    return saveUserDataToCloud(userId, { stats, username: userId });
  }
}
