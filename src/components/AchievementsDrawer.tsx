import React, { useState, useEffect } from 'react';
import { 
  Trophy, X, User, Settings, Flame, ShieldAlert, 
  HelpCircle, Sparkles, Volume2, VolumeX, BarChart2, Coins,
  ShoppingBag, BookOpen, LogIn, LogOut, Check, ArrowRight
} from 'lucide-react';
import { UserStats, Achievement } from '../types';
import { ACHIEVEMENTS } from '../data/achievements';
import { calculateLevelAndProgress, getActivePlayerId } from '../utils/gameHelpers';
import { playClickSound, toggleAudio, isAudioEnabled, playSparkleSound } from '../utils/audio';
import { AuthService, UserSession, FrontendCustomWordList } from '../utils/authService';
import CosmeticShop from './CosmeticShop';
import CustomWordLists from './CustomWordLists';
import { getUserStats, saveUserStats, normalizeUsername } from '../utils/statsManager';
import { fetchUserStatsFromCloud, saveUserStatsToCloud, fetchUserDataFromCloud, saveUserDataToCloud } from '../services/backendApi';

interface AchievementsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  stats: UserStats;
  onStatsChange: (stats: UserStats) => void;
  unlockedIds: string[];
  onUnlockToast: (ach: Achievement) => void;
  
  // Authentication & Global Customization Hooks
  activeSession: UserSession | null;
  onSessionChange: (session: UserSession | null) => void;
  activeAvatar: string;
  onEquipAvatar: (avatar: string) => void;
  activeTheme: string;
  onEquipTheme: (themeId: string) => void;
  unlockedAvatars: string[];
  onUnlockAvatar: (avatar: string) => void;
  unlockedThemes: string[];
  onUnlockTheme: (themeId: string) => void;
  onPlayCustomList: (list: FrontendCustomWordList) => void;
  onBuyStreakFreeze: () => Promise<void>;
  onBuyAvatar: (emoji: string, price: number) => Promise<void>;
  onBuyTheme: (themeId: string, price: number) => Promise<void>;
}

const CATEGORIES = [
  { id: 'all', label: 'All (100)' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'streaks', label: 'Streaks' },
  { id: 'speedrun', label: 'Speedrun' },
  { id: 'vocabulary', label: 'Vocab' },
  { id: 'multiplayer', label: 'Multi' },
  { id: 'secrets', label: 'Secrets 🤫' }
];

const safeJsonParse = (str: string | null, fallback: any) => {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
};

export default function AchievementsDrawer({
  isOpen,
  onClose,
  stats,
  onStatsChange,
  unlockedIds,
  onUnlockToast,
  
  activeSession,
  onSessionChange,
  activeAvatar,
  onEquipAvatar,
  activeTheme,
  onEquipTheme,
  unlockedAvatars,
  onUnlockAvatar,
  unlockedThemes,
  onUnlockTheme,
  onPlayCustomList,
  onBuyStreakFreeze,
  onBuyAvatar,
  onBuyTheme
}: AchievementsDrawerProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'shop' | 'lists' | 'trophies' | 'settings'>('profile');
  const [achCategory, setAchCategory] = useState<string>('all');
  const [soundOn, setSoundOn] = useState(isAudioEnabled());

  // Authentication Fields
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem('arcade_remember_me') === 'true';
  });
  const [usernameInput, setUsernameInput] = useState(() => {
    const saved = localStorage.getItem('arcade_remember_me') === 'true';
    return saved ? localStorage.getItem('arcade_remembered_username') || '' : '';
  });
  const [passwordInput, setPasswordInput] = useState(() => {
    const saved = localStorage.getItem('arcade_remember_me') === 'true';
    return saved ? localStorage.getItem('arcade_remembered_password') || '' : '';
  });
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Edit Nickname Field
  const [nicknameInput, setNicknameInput] = useState('');
  const [editingNickname, setEditingNickname] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const [playtime, setPlaytime] = useState(0);
  const [winPercentage, setWinPercentage] = useState(0);

  useEffect(() => {
    setPlaytime(stats.totalPlayTime || 0);
    const rate = stats.totalPlayed > 0 ? Math.round((stats.totalSolved / stats.totalPlayed) * 100) : 0;
    setWinPercentage(rate);
  }, [stats]);

  useEffect(() => {
    if (activeSession) {
      setNicknameInput(activeSession.profile?.nickname || activeSession.username);
    }
  }, [activeSession]);

  if (!isOpen) return null;

  const { level, nextLevelXp, progressPercentage } = calculateLevelAndProgress(stats.xp);
  const winRate = stats.totalPlayed > 0 ? Math.round((stats.totalSolved / stats.totalPlayed) * 100) : 0;

  const formatPlayTime = (seconds: number) => {
    const s = seconds || 0;
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const remainingSeconds = s % 60;
    if (m < 60) return `${m}m ${remainingSeconds}s`;
    const h = Math.floor(m / 60);
    const remainingMinutes = m % 60;
    return `${h}h ${remainingMinutes}m`;
  };

  // Toggle Sound Effects
  const handleSoundToggle = () => {
    const nextVal = !soundOn;
    setSoundOn(nextVal);
    toggleAudio(nextVal);
    playClickSound();
  };

  // Sync Progress Trigger
  const handleSyncProgress = async () => {
    if (!activeSession) return;
    setSyncing(true);
    setAuthError('');
    setAuthSuccess('');

    try {
      const updated = await AuthService.sync(
        activeSession.username,
        stats,
        unlockedIds,
        {
          nickname: nicknameInput || activeSession.username,
          avatar: activeAvatar,
          theme: activeTheme,
          unlockedAvatars,
          unlockedThemes
        }
      );
      onSessionChange(updated);
      setAuthSuccess('Game progress successfully saved locally!');
      playSparkleSound();
    } catch (err: any) {
      setAuthError(err.message || 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  // Submit Register or Login Form
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    playClickSound();

    const u = usernameInput.trim().toLowerCase();
    const p = passwordInput.trim();

    if (!u || !p) {
      setAuthError('Please fill in all fields.');
      return;
    }

    try {
      let session: UserSession;
      if (isRegisterMode) {
        // Step 2: Safe Guest Data Syncing Check
        let initialStats = { coins: 0, xp: 0, level: 1, streak: 0, trophies: [] as string[] };
        const mergeCheckbox = document.getElementById('merge-stats') as HTMLInputElement | null;
        const syncGuestData = mergeCheckbox ? mergeCheckbox.checked : false;

        if (syncGuestData) {
          try {
            const guestStatsRaw = localStorage.getItem('hangy_stats_guest');
            const parsedGuestStats = safeJsonParse(guestStatsRaw, {});
            const guestStats = JSON.parse(JSON.stringify(parsedGuestStats));
            
            const guestAchievementsRaw = localStorage.getItem('arcadeHangmanAchievements_guest');
            const parsedGuestAchievements = safeJsonParse(guestAchievementsRaw, []);
            const guestAchievements = JSON.parse(JSON.stringify(parsedGuestAchievements));

            initialStats = {
              coins: Number(guestStats?.coins) || 0,
              xp: Number(guestStats?.xp) || 0,
              level: Number(guestStats?.level) || 1,
              streak: Number(guestStats?.currentStreak || guestStats?.streak) || 0,
              trophies: Array.isArray(guestStats?.trophies) ? guestStats.trophies : (Array.isArray(guestAchievements) ? guestAchievements : [])
            };

            // Immediately delete the guest storage keys to prevent re-merging
            localStorage.removeItem('hangy_stats_guest');
            localStorage.removeItem('arcadeHangmanAchievements_guest');
          } catch (err) {
            console.warn("Could not sync guest data, falling back to clean stats:", err);
          }
        }

        const userId = 'user_' + Date.now();
        const finalStats: UserStats = {
          ownerId: userId,
          coins: initialStats.coins,
          currentStreak: initialStats.streak,
          highestStreak: initialStats.streak,
          lastPlayedDate: null,
          streakFreezes: 0,
          xp: initialStats.xp,
          totalSolved: 0,
          totalPlayed: 0,
          totalPlayTime: 0
        };
        const finalTrophies = initialStats.trophies;

        // Try API registration first
        try {
          session = await AuthService.register(u, p);
        } catch (serverErr) {
          console.warn("Server-side registration failed, falling back to local storage creation:", serverErr);
          
          session = {
            id: userId,
            username: u,
            stats: finalStats,
            unlockedAchievements: finalTrophies,
            customWordLists: [],
            profile: {
              nickname: u,
              avatar: '🎮',
              theme: 'classic',
              unlockedAvatars: ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'],
              unlockedThemes: ['classic']
            }
          };

          // Save account locally to simulate success
          try {
            localStorage.setItem('arcade_hangman_local_user_' + u, JSON.stringify({
              id: userId,
              username: u,
              passwordHash: p,
              profile: session.profile
            }));
          } catch (e) {
            console.error("Local storage user save error:", e);
          }

          AuthService.setSession(session);
        }

        // Save local stats & achievements for the new user ID using PlayerStorageManager
        try {
          saveUserStats(session.id, finalStats);
          localStorage.setItem('arcadeHangmanAchievements_' + session.id, JSON.stringify(finalTrophies));
          // Save to Cloud KV backend database
          saveUserDataToCloud(u, session);
        } catch (e) {
          console.error("Local storage stats save error:", e);
        }

        setAuthSuccess(`Welcome, ${u}! Account created successfully!`);
      } else {
        // Strict lookup in local storage first to prevent overwriting/loss
        const normKey = 'HANGY_PERMA_STORAGE_' + u;
        const existingSessionRaw = localStorage.getItem(normKey);
        let existingSession = existingSessionRaw ? safeJsonParse(existingSessionRaw, null) : null;

        // Try to fetch unified user profile from the Cloud KV backend database
        let cloudSession = null;
        try {
          cloudSession = await fetchUserDataFromCloud(u);
        } catch (e) {
          console.warn("Could not fetch user data from cloud on login:", e);
        }

        // Merge logic to prevent crashes from old/incomplete user data
        if (cloudSession) {
          const defaultProfile = {
            nickname: u,
            avatar: '🎮',
            theme: 'classic',
            unlockedAvatars: ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'],
            unlockedThemes: ['classic']
          };

          const statsObj = cloudSession.stats || cloudSession;

          if (!cloudSession.id) {
            cloudSession = {
              id: 'user_' + Date.now(),
              username: u,
              stats: statsObj,
              unlockedAchievements: cloudSession.unlockedAchievements || [],
              customWordLists: cloudSession.customWordLists || [],
              profile: {
                ...defaultProfile,
                ...(cloudSession.profile || {})
              }
            };
          } else {
            cloudSession.profile = {
              ...defaultProfile,
              ...(cloudSession.profile || {})
            };
            cloudSession.stats = {
              ...cloudSession.stats,
              ...statsObj
            };
          }

          if (existingSession) {
            existingSession = {
              ...existingSession,
              ...cloudSession,
              stats: {
                ...existingSession.stats,
                ...cloudSession.stats
              },
              unlockedAchievements: Array.from(new Set([
                ...(existingSession.unlockedAchievements || []),
                ...(cloudSession.unlockedAchievements || [])
              ])),
              profile: {
                ...existingSession.profile,
                ...cloudSession.profile
              }
            };
          } else {
            existingSession = cloudSession;
          }

          // Save to local storage as backup
          localStorage.setItem(normKey, JSON.stringify(existingSession));
        }

        try {
          session = await AuthService.login(u, p);
          // If logged in successfully, merge and restore from the existing local data if present
          if (existingSession) {
            session = {
              ...session,
              stats: {
                ...session.stats,
                ...existingSession.stats
              },
              unlockedAchievements: Array.from(new Set([
                ...(session.unlockedAchievements || []),
                ...(existingSession.unlockedAchievements || [])
              ])),
              profile: {
                ...session.profile,
                ...existingSession.profile
              }
            };
          }
          AuthService.setSession(session);
          setAuthSuccess(`Welcome back, ${u}!`);
        } catch (err: any) {
          // Check local storage user fallback
          const localUserRaw = localStorage.getItem('arcade_hangman_local_user_' + u);
          if (localUserRaw || existingSession) {
            try {
              const localUser = localUserRaw ? safeJsonParse(localUserRaw, null) : null;
              if (localUser && localUser.passwordHash !== p) {
                throw new Error("Invalid password");
              }
              
              if (existingSession) {
                session = existingSession;
              } else {
                const userStats = getUserStats(localUser.id);
                const cachedAchievements = localStorage.getItem('arcadeHangmanAchievements_' + localUser.id);
                let unlockedAchievements = safeJsonParse(cachedAchievements, []);

                session = {
                  id: localUser.id,
                  username: u,
                  stats: userStats,
                  unlockedAchievements,
                  customWordLists: [],
                  profile: localUser.profile
                };
              }
              
              AuthService.setSession(session);
              setAuthSuccess(`Welcome back, ${u}!`);
            } catch (e) {
              setAuthError("Account not found. Please Sign Up first!");
              return;
            }
          } else {
            const msg = err.message || '';
            if (msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('not found') || msg.toLowerCase().includes('failed to fetch')) {
              setAuthError("Account not found. Please Sign Up first!");
            } else {
              setAuthError(err.message || 'Login failed.');
            }
            return;
          }
        }
      }

      onSessionChange(session);
      
      // Update local states from loaded server session (ignoring stats which are local-only)
      onEquipAvatar(session.profile?.avatar || '🎮');
      onEquipTheme(session.profile?.theme || 'classic');
      
      // Merge array of avatars and themes
      if (session.profile?.unlockedAvatars) {
        session.profile.unlockedAvatars.forEach(onUnlockAvatar);
      }
      if (session.profile?.unlockedThemes) {
        session.profile.unlockedThemes.forEach(onUnlockTheme);
      }

      // Clear guest data from localStorage to prevent subsequent duplicate merges
      const guestId = localStorage.getItem('arcade_player_id');
      if (guestId) {
        localStorage.removeItem(`hangman_data_stats_${guestId}`);
        localStorage.removeItem(`hangman_data_achievements_${guestId}`);
        localStorage.removeItem(`arcade_unlocked_avatars_${guestId}`);
        localStorage.removeItem(`arcade_unlocked_themes_${guestId}`);
        localStorage.removeItem(`arcade_active_avatar_${guestId}`);
        localStorage.removeItem(`arcade_active_theme_${guestId}`);
        localStorage.removeItem(`arcade_player_name_${guestId}`);
        localStorage.removeItem(`arcade_player_avatar_${guestId}`);
        localStorage.removeItem('arcade_player_id');
      }

      // Save or clear remembered credentials
      if (rememberMe) {
        localStorage.setItem('arcade_remember_me', 'true');
        localStorage.setItem('arcade_remembered_username', u);
        localStorage.setItem('arcade_remembered_password', p);
      } else {
        localStorage.removeItem('arcade_remember_me');
        localStorage.removeItem('arcade_remembered_username');
        localStorage.removeItem('arcade_remembered_password');
      }

      // Clear input fields if not remembered
      if (!rememberMe) {
        setUsernameInput('');
        setPasswordInput('');
      }
      playSparkleSound();
    } catch (err: any) {
      console.error("Sign-up Failure Details:", err);
      setAuthError(err.message || 'Authentication failed.');
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    // Explicitly reset the React states holding playtime and winPercentage to 0
    setPlaytime(0);
    setWinPercentage(0);

    playClickSound();
    if (activeSession) {
      try {
        await AuthService.sync(
          activeSession.username,
          stats,
          unlockedIds,
          {
            nickname: nicknameInput || activeSession.username,
            avatar: activeAvatar,
            theme: activeTheme,
            unlockedAvatars,
            unlockedThemes
          }
        );
      } catch (err) {
        console.error('Failed to sync state before logout', err);
      }
    }
    
    // Clear active session and guest cache from storage
    AuthService.logout();
    localStorage.removeItem('hangy_arcade_user_guest');
    localStorage.removeItem('hangy_stats_guest');
    localStorage.removeItem('arcadeHangmanAchievements_guest');
    
    // Synchronously force reset all statistics state to absolute zero
    onStatsChange({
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
    });

    onSessionChange(null);
    setAuthSuccess('Logged out successfully.');
  };

  // Save/Update Nickname
  const handleSaveNickname = async () => {
    setEditingNickname(false);
    playClickSound();
    if (activeSession) {
      const updated = await AuthService.sync(activeSession.username, stats, unlockedIds, {
        nickname: nicknameInput,
        avatar: activeAvatar,
        theme: activeTheme,
        unlockedAvatars,
        unlockedThemes
      });
      onSessionChange(updated);
      setAuthSuccess('Nickname updated!');
    }
  };

  // Save custom word list
  const handleSaveCustomList = async (list: Omit<FrontendCustomWordList, 'id'> & { id?: string }) => {
    if (activeSession) {
      const saved = await AuthService.saveWordList(activeSession.username, list);
      const session = AuthService.getSession();
      onSessionChange(session);
    } else {
      // Guest word list saving in local storage
      const pId = getActivePlayerId();
      const guestListsRaw = localStorage.getItem(`arcade_hangman_guest_lists_${pId}`);
      let guestLists: FrontendCustomWordList[] = [];
      if (guestListsRaw) {
        try {
          guestLists = JSON.parse(guestListsRaw) || [];
        } catch (e) {
          console.error('Failed to parse guest word lists', e);
        }
      }
      
      const newListId = list.id || `guest-${Date.now()}`;
      const newList: FrontendCustomWordList = {
        id: newListId,
        name: list.name,
        description: list.description || '',
        words: list.words
      };

      const updated = guestLists.filter(l => l.id !== newListId);
      updated.push(newList);
      localStorage.setItem(`arcade_hangman_guest_lists_${pId}`, JSON.stringify(updated));
    }
  };

  // Delete custom word list
  const handleDeleteCustomList = async (id: string) => {
    if (activeSession) {
      await AuthService.deleteWordList(activeSession.username, id);
      const session = AuthService.getSession();
      onSessionChange(session);
    } else {
      // Guest word list deletion
      const pId = getActivePlayerId();
      const guestListsRaw = localStorage.getItem(`arcade_hangman_guest_lists_${pId}`);
      if (guestListsRaw) {
        try {
          const guestLists: FrontendCustomWordList[] = JSON.parse(guestListsRaw) || [];
          const updated = guestLists.filter(l => l.id !== id);
          localStorage.setItem(`arcade_hangman_guest_lists_${pId}`, JSON.stringify(updated));
        } catch (e) {
          console.error('Failed to delete guest custom list', e);
        }
      }
    }
  };

  // Load wordlists to display
  const getDisplayWordLists = (): FrontendCustomWordList[] => {
    if (activeSession) {
      return activeSession.customWordLists || [];
    }
    const pId = getActivePlayerId();
    const guestListsRaw = localStorage.getItem(`arcade_hangman_guest_lists_${pId}`);
    if (guestListsRaw) {
      try {
        return JSON.parse(guestListsRaw) || [];
      } catch (e) {
        console.error('Failed to parse display word lists', e);
      }
    }
    return [];
  };

  // Filter achievements
  const filteredAchievements = ACHIEVEMENTS.filter(ach => {
    if (achCategory === 'all') return true;
    return ach.category === achCategory;
  });

  const getRarityBadgeStyle = (rarity: string) => {
    switch (rarity) {
      case 'legendary': return 'bg-amber-100 text-amber-800 border-amber-300';
      case 'epic': return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'rare': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div id="drawer-overlay" className="fixed inset-0 z-40 bg-[#121212]/50 backdrop-blur-xs flex justify-end">
      {/* Background click close */}
      <div className="absolute inset-0" onClick={onClose}></div>

      {/* Slideout Panel */}
      <div
        id="drawer-panel"
        className="relative w-full max-w-md bg-white h-full border-l-4 border-[#121212] flex flex-col z-50 shadow-[-8px_0px_0px_#121212] animate-[slideIn_0.22s_ease-out]"
      >
        {/* Header */}
        <div className="p-4 border-b-4 border-[#121212] bg-[#006699] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Settings className="w-6 h-6 animate-spin-slow" />
            <span className="font-black text-lg tracking-wider uppercase">Arcade Dashboard</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg border-2 border-white hover:bg-black/20 text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs inside Drawer */}
        <div className="flex border-b-4 border-[#121212] bg-gray-50 p-1 gap-1 overflow-x-auto scrollbar-none">
          <button
            onClick={() => { playClickSound(); setActiveTab('profile'); }}
            className={`px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider border-2 border-[#121212] transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#ffeb3b] text-[#121212] shadow-[2px_2px_0px_#121212]'
                : 'bg-white text-gray-600 border-transparent hover:bg-gray-100'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Profile
          </button>

          <button
            onClick={() => { playClickSound(); setActiveTab('shop'); }}
            className={`px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider border-2 border-[#121212] transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              activeTab === 'shop'
                ? 'bg-[#ffeb3b] text-[#121212] shadow-[2px_2px_0px_#121212]'
                : 'bg-white text-gray-600 border-transparent hover:bg-gray-100'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />
            Shop
          </button>

          <button
            onClick={() => { playClickSound(); setActiveTab('lists'); }}
            className={`px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider border-2 border-[#121212] transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              activeTab === 'lists'
                ? 'bg-[#ffeb3b] text-[#121212] shadow-[2px_2px_0px_#121212]'
                : 'bg-white text-gray-600 border-transparent hover:bg-gray-100'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-sky-500" />
            Lists
          </button>
          
          <button
            onClick={() => { playClickSound(); setActiveTab('trophies'); }}
            className={`px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider border-2 border-[#121212] transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              activeTab === 'trophies'
                ? 'bg-[#ffeb3b] text-[#121212] shadow-[2px_2px_0px_#121212]'
                : 'bg-white text-gray-600 border-transparent hover:bg-gray-100'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500" />
            Trophies
          </button>

          <button
            onClick={() => { playClickSound(); setActiveTab('settings'); }}
            className={`px-3 py-2.5 rounded-lg font-black text-xs uppercase tracking-wider border-2 border-[#121212] transition-all flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-[#ffeb3b] text-[#121212] shadow-[2px_2px_0px_#121212]'
                : 'bg-white text-gray-600 border-transparent hover:bg-gray-100'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Settings
          </button>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#5ae0ff]/5">
          
          {/* PROFILE & AUTHENTICATION VIEW */}
          {activeTab === 'profile' && (
            <div className="flex flex-col gap-5 text-left">
              
              {/* Authenticated Header or Login Form */}
              {activeSession ? (
                <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212]">
                  <div className="flex items-start justify-between gap-3 relative pb-3 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <span
                        onClick={() => {
                          playClickSound();
                          setShowAvatarPicker(!showAvatarPicker);
                        }}
                        className="text-4xl bg-gray-100 p-2 rounded-xl border border-[#121212] hover:bg-yellow-50 hover:scale-105 active:scale-95 transition-all cursor-pointer relative group flex items-center justify-center shadow-[2px_2px_0px_#121212] shrink-0 select-none"
                        title="Click to dynamically change avatar"
                        role="button"
                        tabIndex={0}
                      >
                        {activeAvatar}
                        {/* Tiny edit icon badge */}
                        <span className="absolute -bottom-1 -right-1 bg-[#121212] text-white rounded-full p-0.5 border border-white opacity-90 group-hover:opacity-100 transition-opacity duration-200 shadow-sm">
                          <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                          </svg>
                        </span>
                      </span>

                      {showAvatarPicker && (
                        <>
                          {/* Click-away backdrop */}
                          <div 
                            className="fixed inset-0 z-40 cursor-default" 
                            onClick={() => setShowAvatarPicker(false)}
                          />
                          <div className="absolute top-14 left-0 z-50 bg-white border-2 border-[#121212] rounded-xl p-3.5 shadow-[4px_4px_0px_#121212] w-64">
                            <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-gray-100">
                              <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Locker Avatars</span>
                              <button 
                                onClick={() => setShowAvatarPicker(false)}
                                className="text-gray-400 hover:text-gray-600 text-[10px] font-black uppercase cursor-pointer"
                              >
                                Close
                              </button>
                            </div>
                            <div className="grid grid-cols-5 gap-2 max-h-36 overflow-y-auto pr-1 scrollbar-none">
                              {unlockedAvatars.map(emoji => (
                                <button
                                  key={emoji}
                                  onClick={async () => {
                                    playClickSound();
                                    onEquipAvatar(emoji);
                                    setShowAvatarPicker(false);
                                    if (activeSession) {
                                      try {
                                        const updated = await AuthService.sync(
                                          activeSession.username,
                                          stats,
                                          unlockedIds,
                                          {
                                            nickname: nicknameInput || activeSession.username,
                                            avatar: emoji,
                                            theme: activeTheme,
                                            unlockedAvatars,
                                            unlockedThemes
                                          }
                                        );
                                        onSessionChange(updated);
                                      } catch (err) {
                                        console.error("Failed to sync avatar selection", err);
                                      }
                                    }
                                    playSparkleSound();
                                  }}
                                  className={`text-2xl p-1.5 rounded-lg border-2 hover:bg-yellow-50 hover:scale-105 active:scale-95 transition-all flex items-center justify-center cursor-pointer ${
                                    activeAvatar === emoji ? 'bg-yellow-100 border-[#121212]' : 'bg-gray-50 border-transparent hover:border-[#121212]/30'
                                  }`}
                                  title="Equip Avatar"
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>
                        </>
                      )}

                      <div className="min-w-0">
                        {editingNickname ? (
                          <div className="flex flex-wrap gap-1.5 mt-1">
                            <input
                              type="text"
                              value={nicknameInput}
                              onChange={(e) => setNicknameInput(e.target.value)}
                              className="bg-gray-50 border border-gray-300 rounded px-1.5 py-0.5 text-xs font-bold w-24 max-w-full"
                            />
                            <button
                              onClick={handleSaveNickname}
                              className="px-2 py-0.5 bg-green-500 text-white font-black text-[10px] rounded border border-black cursor-pointer select-none active:scale-95 transition-all"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-baseline gap-1.5">
                            <h3 className="font-black text-sm sm:text-base text-[#121212] uppercase tracking-wide truncate max-w-[120px]">
                              {nicknameInput || activeSession.username}
                            </h3>
                            <button
                              onClick={() => setEditingNickname(true)}
                              className="text-[10px] text-gray-400 hover:underline font-bold"
                            >
                              Edit
                            </button>
                          </div>
                        )}
                        <p className="text-[9px] text-gray-500 font-bold uppercase tracking-wider truncate">
                          Ranked Account • @{activeSession.username}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={handleLogout}
                      className="px-2.5 py-1.5 bg-red-50 text-red-600 border border-[#0e8888] hover:bg-red-100 font-black text-[10px] uppercase rounded-lg flex items-center gap-1 cursor-pointer select-none transition-all duration-100 active:scale-95 shrink-0"
                      style={{ borderColor: '#0e8888' }}
                      title="Log Out"
                    >
                      <LogOut className="w-3.5 h-3.5 pointer-events-none" /> Log Out
                    </button>
                  </div>

                  {/* Synchronize Manual Trigger */}
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-green-600 font-black flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> PROGRESS BACKED UP
                    </span>
                    <button
                      onClick={handleSyncProgress}
                      disabled={syncing}
                      className="px-3 py-1.5 bg-[#ffeb3b] hover:bg-[#ffd600] text-[#121212] font-black text-[10px] uppercase rounded border border-black shadow-[1.5px_1.5px_0px_#121212] active:translate-y-[1px] cursor-pointer"
                    >
                      {syncing ? 'Saving...' : 'Force Sync Progress'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white border-2 border-[#121212] rounded-xl p-5 shadow-[3px_3px_0px_#121212]">
                  <div className="flex justify-between items-center border-b border-gray-100 pb-2 mb-4">
                    <h3 className="font-black text-sm uppercase text-[#121212]">
                      {isRegisterMode ? 'Sign Up Account' : 'User Log In'}
                    </h3>
                    <button
                      onClick={() => { playClickSound(); setIsRegisterMode(!isRegisterMode); setAuthError(''); setAuthSuccess(''); }}
                      className="text-xs text-[#006699] hover:underline font-bold border border-[#0e8888] rounded px-1.5 py-0.5 cursor-pointer select-none transition-all duration-100 active:scale-95 flex items-center justify-center"
                      style={{ borderColor: '#0e8888' }}
                    >
                      {isRegisterMode ? 'Already have an account? Log In' : 'Need an account? Sign Up'}
                    </button>
                  </div>

                  <form onSubmit={handleAuthSubmit} className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-black text-gray-400 uppercase">Username</label>
                      <input
                        type="text"
                        placeholder="USERNAME"
                        value={usernameInput}
                        onChange={(e) => setUsernameInput(e.target.value)}
                        className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 font-black text-xs uppercase"
                        required
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[9px] font-black text-gray-400 uppercase">Secret Password</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 font-black text-xs"
                        required
                      />
                    </div>

                    <div className="flex items-center gap-2 mt-1">
                      <input
                        type="checkbox"
                        id="remember-me"
                        checked={rememberMe}
                        onChange={(e) => {
                          playClickSound();
                          setRememberMe(e.target.checked);
                        }}
                        className="rounded border-gray-300 focus:ring-[#ff3a3a] cursor-pointer"
                      />
                      <label htmlFor="remember-me" className="text-[10px] text-gray-500 font-bold leading-tight select-none cursor-pointer">
                        Remember credentials on this device
                      </label>
                    </div>

                    {isRegisterMode && (
                      <div className="flex items-center gap-2 mt-1">
                        <input
                          type="checkbox"
                          id="merge-stats"
                          defaultChecked
                          className="rounded border-gray-300 focus:ring-[#ff3a3a]"
                        />
                        <label htmlFor="merge-stats" className="text-[10px] text-gray-500 font-bold leading-tight">
                          Import and sync current guest coins, xp, and trophies to account
                        </label>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="mt-2 w-full py-2 bg-[#ffeb3b] hover:bg-[#ffd600] text-[#121212] font-black text-xs uppercase tracking-widest rounded-lg border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer flex justify-center items-center gap-1"
                    >
                      <LogIn className="w-4 h-4" />
                      {isRegisterMode ? 'Create Account' : 'Log In'}
                    </button>
                  </form>
                </div>
              )}

              {/* Toast / Status feedbacks */}
              {authError && (
                <div className="p-2.5 bg-red-50 border border-red-300 text-red-800 rounded-lg text-xs font-bold">
                  ⚠️ {authError}
                </div>
              )}
              {authSuccess && (
                <div className="p-2.5 bg-green-50 border border-green-300 text-green-800 rounded-lg text-xs font-bold animate-pulse">
                  🎉 {authSuccess}
                </div>
              )}

              {/* Level & XP card */}
              <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212] relative overflow-hidden">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest">Level Progression</h3>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-3xl font-black text-[#121212]">LEVEL {level}</span>
                  <span className="text-xs font-bold text-gray-500">XP: {stats.xp} / {nextLevelXp}</span>
                </div>

                {/* Level progress bar */}
                <div className="w-full h-3.5 bg-gray-100 border border-[#121212] rounded-full mt-3 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#ff3a3a] to-[#ff3385] border-r border-[#121212]"
                    style={{ width: `${progressPercentage}%` }}
                  ></div>
                </div>
              </div>

              {/* Streaks & Coins Card */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212] flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-wider">Streak</span>
                    <Flame className="w-5 h-5 text-orange-500 fill-orange-400 animate-pulse" />
                  </div>
                  <div className="mt-2">
                    <div className="text-2xl font-black text-[#121212]">{stats.currentStreak} Days</div>
                    <div className="text-[10px] font-bold text-gray-500">Best: {stats.highestStreak} Days</div>
                  </div>
                </div>

                <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212] flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-gray-400 uppercase tracking-wider">Wallet</span>
                    <Coins className="w-5 h-5 text-yellow-500 fill-yellow-400" />
                  </div>
                  <div className="mt-2">
                    <div className="text-2xl font-black text-amber-500">{stats.coins}🪙</div>
                    <div className="text-[10px] font-bold text-gray-500">Earned in matches</div>
                  </div>
                </div>
              </div>

              {/* Stats Ticker Table */}
              <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212] hover:shadow-[4px_4px_0px_#121212] transition-all hover:scale-[1.01]">
                <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3 flex items-center gap-1.5 border-b border-gray-100 pb-2">
                  <BarChart2 className="w-4 h-4 text-[#006699]" />
                  Playtime Statistics
                </h3>
                <div className="flex flex-col gap-2 text-sm font-semibold text-[#121212]">
                  <div className="flex justify-between py-1.5 border-b border-gray-50 hover:bg-gray-50 px-2 rounded-lg transition-colors duration-150">
                    <span className="text-gray-500">Total Played</span>
                    <span className="font-bold text-[#121212] bg-gray-100/80 px-2 py-0.5 rounded-md border border-[#121212]/10">{stats.totalPlayed} games</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-50 hover:bg-gray-50 px-2 rounded-lg transition-colors duration-150">
                    <span className="text-gray-500">Words Solved</span>
                    <span className="font-bold text-sky-600 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">{stats.totalSolved} words</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-50 hover:bg-gray-50 px-2 rounded-lg transition-colors duration-150">
                    <span className="text-gray-500">Win Rate</span>
                    <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">{winPercentage}%</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-gray-50 hover:bg-gray-50 px-2 rounded-lg transition-colors duration-150">
                    <span className="text-gray-500">Play Time</span>
                    <span className="font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">{formatPlayTime(playtime)}</span>
                  </div>
                  <div className="flex justify-between py-1.5 hover:bg-gray-50 px-2 rounded-lg transition-colors duration-150">
                    <span className="text-gray-500">Streak Freezes Owned</span>
                    <span className="font-bold text-[#ff3385] bg-pink-50 px-2 py-0.5 rounded-md border border-pink-100">{stats.streakFreezes} active</span>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* COSMETIC SHOP VIEW */}
          {activeTab === 'shop' && (
            <CosmeticShop
              stats={stats}
              onStatsChange={onStatsChange}
              unlockedAvatars={unlockedAvatars}
              onUnlockAvatar={onUnlockAvatar}
              unlockedThemes={unlockedThemes}
              onUnlockTheme={onUnlockTheme}
              activeAvatar={activeAvatar}
              onEquipAvatar={onEquipAvatar}
              activeTheme={activeTheme}
              onEquipTheme={onEquipTheme}
              onBuyStreakFreeze={onBuyStreakFreeze}
              onBuyAvatar={onBuyAvatar}
              onBuyTheme={onBuyTheme}
            />
          )}

          {/* CUSTOM WORDLISTS VIEW */}
          {activeTab === 'lists' && (
            <CustomWordLists
              isLoggedIn={!!activeSession}
              username={activeSession?.username || ''}
              customWordLists={getDisplayWordLists()}
              onSaveList={handleSaveCustomList}
              onDeleteList={handleDeleteCustomList}
              onPlayList={(list) => {
                onPlayCustomList(list);
                onClose();
              }}
            />
          )}

          {/* TROPHIES VIEW */}
          {activeTab === 'trophies' && (
            <div className="flex flex-col gap-4 text-left">
              {/* Progress Tracker */}
              <div className="bg-white border-2 border-[#121212] rounded-xl p-3 shadow-[2px_2px_0px_#121212] flex items-center justify-between">
                <div>
                  <h4 className="font-black text-sm text-[#121212] uppercase tracking-wide">Trophy Cabinet</h4>
                  <p className="text-xs text-gray-500 font-bold">{unlockedIds.length} / 100 Trophies Unlocked</p>
                </div>
                <div className="px-3 py-1.5 bg-[#4caf50] text-white font-black text-xs rounded-full border border-[#121212]">
                  {Math.round((unlockedIds.length / 100) * 100)}% Complete
                </div>
              </div>

              {/* Categories horizontally scrollable */}
              <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => { playClickSound(); setAchCategory(cat.id); }}
                    className={`px-3 py-1.5 rounded-lg font-black text-xs uppercase tracking-wider shrink-0 border border-[#121212] cursor-pointer ${
                      achCategory === cat.id
                        ? 'bg-[#006699] text-white shadow-[1px_1px_0px_#121212]'
                        : 'bg-white text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* List of achievements */}
              <div className="flex flex-col gap-3 max-h-[450px] overflow-y-auto pr-1">
                {filteredAchievements.map(ach => {
                  const isUnlocked = unlockedIds.includes(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={`h-auto min-h-[4rem] p-3 border-2 border-[#121212] rounded-xl flex items-center gap-3 shadow-[2px_2px_0px_#121212] relative overflow-hidden transition-all duration-100 ${
                        isUnlocked 
                          ? 'bg-white opacity-100' 
                          : 'bg-gray-100 opacity-75'
                      }`}
                    >
                      {/* Left icon badge */}
                      <div className={`p-2 rounded-lg border-2 border-[#121212] shrink-0 ${
                        isUnlocked 
                          ? 'bg-yellow-100 text-yellow-600' 
                          : 'bg-gray-200 text-gray-400'
                      }`}>
                        <Trophy className="w-5 h-5" />
                      </div>

                      {/* Flex Column for Text */}
                      <div className="flex-1 flex flex-col justify-center min-w-0 py-1 text-left">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-sm text-[#121212] tracking-wide truncate">{ach.title}</h4>
                          <span className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded border border-[#121212] ${getRarityBadgeStyle(ach.rarity)}`}>
                            {ach.rarity}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 font-medium mt-1 leading-tight break-words whitespace-normal">{ach.description}</p>
                      </div>

                      {/* Right: Locked/Unlocked Status label */}
                      <div className="shrink-0 ml-2">
                        {isUnlocked ? (
                          <span className="text-[10px] font-black uppercase bg-green-100 text-green-700 border border-green-400 px-2.5 py-1 rounded-md shadow-[1px_1px_0px_#121212]">
                            Unlocked
                          </span>
                        ) : (
                          <span className="text-[10px] font-black uppercase bg-gray-200 text-gray-500 border border-gray-300 px-2.5 py-1 rounded-md shadow-[1px_1px_0px_#121212]">
                            Locked
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SETTINGS VIEW */}
          {activeTab === 'settings' && (
            <div className="flex flex-col gap-4 text-left">
              <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212] flex flex-col gap-4">
                <h3 className="font-black text-sm uppercase text-gray-400 tracking-wider border-b pb-2">General Prefs</h3>
                
                {/* Audio toggler */}
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-black text-sm text-[#121212]">Sound Effects</h4>
                    <p className="text-xs text-gray-500 font-medium">Bleeps, correct rings, and defeat buzzers</p>
                  </div>
                  <button
                    onClick={handleSoundToggle}
                    className={`p-2.5 rounded-lg border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[2px] active:shadow-[0px_0px_0px_#121212] transition-all cursor-pointer ${
                      soundOn ? 'bg-green-400' : 'bg-gray-300'
                    }`}
                  >
                    {soundOn ? <Volume2 className="w-5 h-5 text-[#121212]" /> : <VolumeX className="w-5 h-5 text-gray-600" />}
                  </button>
                </div>
              </div>

              {/* Instructions / How to play */}
              <div className="bg-white border-2 border-[#121212] rounded-xl p-4 shadow-[3px_3px_0px_#121212]">
                <h3 className="font-black text-sm uppercase text-gray-400 tracking-wider border-b pb-2 mb-2">How To Play</h3>
                <ul className="list-disc pl-4 text-xs font-semibold text-[#121212] flex flex-col gap-2.5 leading-relaxed">
                  <li><strong>Classic Mode:</strong> Pick a word category (including your custom lists) and solve without failing 6 guesses. Hint is available for coins!</li>
                  <li><strong>Time Attack:</strong> Rapid solving sprint! Guess words in 60s. Earn score multipliers on streak correct letters.</li>
                  <li><strong>Daily Word:</strong> One shared puzzle per day. Solves count for streak flame levels.</li>
                  <li><strong>Multiplayer Duel / Party:</strong> Lobby invite links let you play turns with friends, chat, and react with real-time candy emojis!</li>
                </ul>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
