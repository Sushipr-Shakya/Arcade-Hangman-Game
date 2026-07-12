import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Flame, Coins, Trophy, Play, Star, RotateCcw, 
  HelpCircle, Sparkles, BookOpen, Clock, Calendar, 
  Share2, ArrowLeft, ArrowRight, ShieldAlert, Check, Copy, Users
} from 'lucide-react';
import confetti from 'canvas-confetti';

import { UserStats, Achievement, WordItem } from '../types';
import { WORD_LIST } from '../data/words';
import { ACHIEVEMENTS, evaluateAchievements } from '../data/achievements';
import { 
  getStats, saveStats, getUnlockedAchievements, saveUnlockedAchievements,
  recordWin, recordLoss, calculateLevelAndProgress, triggerCustomAchievement,
  encryptSecretChallenge, decryptSecretChallenge, getActivePlayerId,
  getStatsKey, getAchievementsKey
} from '../utils/gameHelpers';
import { 
  playClickSound, playCorrectSound, playWrongSound, playVictorySound, 
  playLoseSound, playSparkleSound 
} from '../utils/audio';

import Gallows from '../components/Gallows';
import Keyboard from '../components/Keyboard';
import EducationalPopup from '../components/EducationalPopup';
import AchievementsDrawer from '../components/AchievementsDrawer';
import MultiplayerLobby from '../components/MultiplayerLobby';

import { AuthService, UserSession, FrontendCustomWordList } from '../utils/authService';
import { THEMES } from '../components/CosmeticShop';
import { getUserStats, saveUserStats, normalizeUsername } from '../utils/statsManager';
import { saveUserStatsToCloud, saveUserDataToCloud } from '../services/backendApi';

const AVATARS = ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'];

// Group WORD_LIST into WORDS categories mapping:
const WORDS: { [category: string]: WordItem[] } = {};
WORD_LIST.forEach(item => {
  if (!WORDS[item.category]) {
    WORDS[item.category] = [];
  }
  WORDS[item.category].push(item);
});

interface GameWrapperProps {
  activeSession: UserSession | null;
  setActiveSession: React.Dispatch<React.SetStateAction<UserSession | null>>;
}

export function GameWrapper({ activeSession, setActiveSession }: GameWrapperProps) {
  const isDataLoadedRef = useRef(false);
  const location = useLocation();

  // 1. Core Profile & Achievement State
  const [stats, setStats] = useState<UserStats>(() => {
    if (activeSession && activeSession.stats) {
      return activeSession.stats;
    }
    const pId = activeSession?.id;
    return getUserStats(pId || 'guest');
  });

  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(() => {
    if (activeSession && activeSession.unlockedAchievements) {
      return activeSession.unlockedAchievements;
    }
    return getUnlockedAchievements();
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<Achievement | null>(null);
  
  const [unlockedAvatars, setUnlockedAvatars] = useState<string[]>(() => {
    if (activeSession?.profile?.unlockedAvatars) {
      return activeSession.profile.unlockedAvatars;
    }
    const pId = getActivePlayerId();
    const cached = localStorage.getItem(`arcade_unlocked_avatars_${pId}`);
    if (cached) {
      try {
        return JSON.parse(cached) || ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'];
      } catch (e) {
        console.error('Failed to parse unlocked avatars', e);
      }
    }
    return ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'];
  });

  const [unlockedThemes, setUnlockedThemes] = useState<string[]>(() => {
    if (activeSession?.profile?.unlockedThemes) {
      return activeSession.profile.unlockedThemes;
    }
    const pId = getActivePlayerId();
    const cached = localStorage.getItem(`arcade_unlocked_themes_${pId}`);
    if (cached) {
      try {
        return JSON.parse(cached) || ['classic'];
      } catch (e) {
        console.error('Failed to parse unlocked themes', e);
      }
    }
    return ['classic'];
  });

  const [activeAvatar, setActiveAvatar] = useState<string>(() => {
    if (activeSession?.profile?.avatar) {
      return activeSession.profile.avatar;
    }
    const pId = getActivePlayerId();
    return localStorage.getItem(`arcade_active_avatar_${pId}`) || '🎮';
  });

  const [activeTheme, setActiveTheme] = useState<string>(() => {
    if (activeSession?.profile?.theme) {
      return activeSession.profile.theme;
    }
    const pId = getActivePlayerId();
    return localStorage.getItem(`arcade_active_theme_${pId}`) || 'classic';
  });

  // 2. Active Mode State
  // 'home' | 'classic-selection' | 'playing-classic' | 'playing-time-attack' | 'playing-daily' | 'multiplayer' | 'custom-challenge'
  const [activeView, setActiveView] = useState<string>('home');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // 3. Game Loop State
  const [secretWord, setSecretWord] = useState('');
  const [category, setCategory] = useState('');
  const [hint, setHint] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [guessedLetters, setGuessedLetters] = useState<string[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [gameStatus, setGameStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [startTime, setStartTime] = useState(0);

  // Post game details
  const [showEduPopup, setShowEduPopup] = useState(false);
  const [coinsReward, setCoinsReward] = useState(0);
  const [xpReward, setXpReward] = useState(0);

  // 4. Time Attack State
  const [timeAttackSeconds, setTimeAttackSeconds] = useState(60);
  const [timeAttackScore, setTimeAttackScore] = useState(0);
  const [timeAttackSolves, setTimeAttackSolves] = useState(0);
  const [timeAttackMultiplier, setTimeAttackMultiplier] = useState(1);

  // 5. Referral/Challenge creation state
  const [refWord, setRefWord] = useState('');
  const [refHint, setRefHint] = useState('');
  const [refCategory, setRefCategory] = useState('Friend Challenge');
  const [challengeLink, setChallengeLink] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);
  const [customGameData, setCustomGameData] = useState<{ word: string; category: string; hint: string } | null>(null);

  // 6. Multiplayer initial roomId state
  const [initialRoomId, setInitialRoomId] = useState<string | null>(null);

  // 7. Temporary Player Name & Avatar state (for multiplayer and logs)
  const [playerName, setPlayerName] = useState(() => {
    if (activeSession?.profile?.nickname) {
      return activeSession.profile.nickname;
    }
    const pId = getActivePlayerId();
    return localStorage.getItem(`arcade_player_name_${pId}`) || `Player_${Math.floor(100 + Math.random() * 900)}`;
  });
  const [playerAvatar, setPlayerAvatar] = useState(() => {
    if (activeSession?.profile?.avatar) {
      return activeSession.profile.avatar;
    }
    const pId = getActivePlayerId();
    return localStorage.getItem(`arcade_player_avatar_${pId}`) || '🕹️';
  });
  const [playerId] = useState(() => {
    if (activeSession?.id) {
      return activeSession.id;
    }
    return getActivePlayerId();
  });

  // Keep state sync on session loading and handle clean reset on logout
  useEffect(() => {
    isDataLoadedRef.current = false;

    const pId = activeSession?.id;
    const expectedOwnerId = pId || 'guest';

    if (activeSession) {
      // 1. Fetch user-specific stats from session
      setStats(activeSession.stats || getUserStats(pId!));

      // 2. Fetch user-specific achievements from session
      setUnlockedAchievements(activeSession.unlockedAchievements || []);

      if (activeSession.profile) {
        if (activeSession.profile.avatar) {
          setActiveAvatar(activeSession.profile.avatar);
          localStorage.setItem(`arcade_active_avatar_${pId}`, activeSession.profile.avatar);
          localStorage.setItem(`arcade_player_avatar_${pId}`, activeSession.profile.avatar);
          setPlayerAvatar(activeSession.profile.avatar);
        }
        if (activeSession.profile.theme) {
          setActiveTheme(activeSession.profile.theme);
          localStorage.setItem(`arcade_active_theme_${pId}`, activeSession.profile.theme);
        }
        if (activeSession.profile.unlockedAvatars) {
          setUnlockedAvatars(activeSession.profile.unlockedAvatars);
          localStorage.setItem(`arcade_unlocked_avatars_${pId}`, JSON.stringify(activeSession.profile.unlockedAvatars));
        }
        if (activeSession.profile.unlockedThemes) {
          setUnlockedThemes(activeSession.profile.unlockedThemes);
          localStorage.setItem(`arcade_unlocked_themes_${pId}`, JSON.stringify(activeSession.profile.unlockedThemes));
        }
        if (activeSession.profile.nickname) {
          setPlayerName(activeSession.profile.nickname);
          localStorage.setItem(`arcade_player_name_${pId}`, activeSession.profile.nickname);
        }
      }
    } else {
      // Clean Reset on Logout: Immediately clear stats to default empty values to prevent screen leak
      setStats({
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
      setUnlockedAchievements([]);

      // Handles guest state recovery/hydration
      const guestId = getActivePlayerId();
      
      const guestStats = getUserStats('guest');
      setStats(guestStats);

      const guestAchievementsKey = 'arcadeHangmanAchievements_guest';
      const guestAchievementsRaw = localStorage.getItem(guestAchievementsKey);
      if (guestAchievementsRaw) {
        try {
          setUnlockedAchievements(JSON.parse(guestAchievementsRaw));
        } catch (_) {
          setUnlockedAchievements([]);
        }
      } else {
        setUnlockedAchievements([]);
      }

      // Load guest configurations
      const cachedAvatar = localStorage.getItem(`arcade_active_avatar_${guestId}`) || '🎮';
      const cachedTheme = localStorage.getItem(`arcade_active_theme_${guestId}`) || 'classic';
      const cachedAvatars = localStorage.getItem(`arcade_unlocked_avatars_${guestId}`);
      const cachedThemes = localStorage.getItem(`arcade_unlocked_themes_${guestId}`);
      const cachedName = localStorage.getItem(`arcade_player_name_${guestId}`) || `Player_${Math.floor(100 + Math.random() * 900)}`;

      setActiveAvatar(cachedAvatar);
      setActiveTheme(cachedTheme);
      setPlayerAvatar(cachedAvatar);
      setPlayerName(cachedName);
      try {
        setUnlockedAvatars(cachedAvatars ? JSON.parse(cachedAvatars) : ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖']);
      } catch (e) {
        setUnlockedAvatars(['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖']);
      }
      try {
        setUnlockedThemes(cachedThemes ? JSON.parse(cachedThemes) : ['classic']);
      } catch (e) {
        setUnlockedThemes(['classic']);
      }
    }

    isDataLoadedRef.current = true;
  }, [activeSession?.id, activeSession?.username]);

  // Auto-Save user profile and state changes immediately to local storage namespaced key
  useEffect(() => {
    if (activeSession && stats) {
      const updatedProfile: UserSession = {
        ...activeSession,
        stats: stats,
        unlockedAchievements: unlockedAchievements,
        profile: {
          nickname: playerName,
          avatar: activeAvatar,
          theme: activeTheme,
          unlockedAvatars,
          unlockedThemes
        }
      };
      try {
        const norm = normalizeUsername(activeSession.username);
        localStorage.setItem(`HANGY_PERMA_STORAGE_${norm}`, JSON.stringify(updatedProfile));
        sessionStorage.setItem('hangy_active_session', norm);
        saveUserDataToCloud(norm, updatedProfile);
      } catch (e) {
        console.error('Failed to auto-save namespaced user profile:', e);
      }
    }
  }, [
    stats,
    unlockedAchievements,
    activeAvatar,
    activeTheme,
    unlockedAvatars,
    unlockedThemes,
    playerName,
    activeSession?.username
  ]);

  // BeforeUnload & VisibilityChange backup for ultimate data loss prevention
  useEffect(() => {
    const backupData = () => {
      if (activeSession && stats) {
        const updatedProfile: UserSession = {
          ...activeSession,
          stats: stats,
          unlockedAchievements: unlockedAchievements,
          profile: {
            nickname: playerName,
            avatar: activeAvatar,
            theme: activeTheme,
            unlockedAvatars,
            unlockedThemes
          }
        };
        try {
          const norm = normalizeUsername(activeSession.username);
          localStorage.setItem(`HANGY_PERMA_STORAGE_${norm}`, JSON.stringify(updatedProfile));
          sessionStorage.setItem('hangy_active_session', norm);
          saveUserDataToCloud(norm, updatedProfile);
        } catch (e) {
          console.error('[Backup Engine] Failed to save backup:', e);
        }
      }
    };

    window.addEventListener('beforeunload', backupData);
    
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        backupData();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', backupData);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [
    activeSession,
    stats,
    unlockedAchievements,
    playerName,
    activeAvatar,
    activeTheme,
    unlockedAvatars,
    unlockedThemes
  ]);

  // Synchronize helper for wins/losses/purchases
  const handleStatsAndTrophyRefresh = async () => {
    const freshStats = getStats();
    const freshTrophies = getUnlockedAchievements();
    setStats(freshStats);
    setUnlockedAchievements(freshTrophies);

    if (activeSession) {
      try {
        const updated = await AuthService.sync(
          activeSession.username,
          freshStats,
          freshTrophies,
          {
            nickname: playerName,
            avatar: activeAvatar,
            theme: activeTheme,
            unlockedAvatars,
            unlockedThemes
          }
        );
        setActiveSession(updated);
      } catch (err) {
        console.error('Failed to sync game results to server', err);
      }
    }
  };

  const handleSessionChange = (session: UserSession | null) => {
    isDataLoadedRef.current = false;
    setActiveSession(session);
  };

  const handleUnlockAvatar = (avatar: string) => {
    const pId = getActivePlayerId();
    setUnlockedAvatars(prev => {
      const next = Array.from(new Set([...prev, avatar]));
      localStorage.setItem(`arcade_unlocked_avatars_${pId}`, JSON.stringify(next));
      return next;
    });
  };

  const handleUnlockTheme = (themeId: string) => {
    const pId = getActivePlayerId();
    setUnlockedThemes(prev => {
      const next = Array.from(new Set([...prev, themeId]));
      localStorage.setItem(`arcade_unlocked_themes_${pId}`, JSON.stringify(next));
      return next;
    });
  };

  const handleEquipAvatar = (avatar: string) => {
    const pId = getActivePlayerId();
    setActiveAvatar(avatar);
    localStorage.setItem(`arcade_active_avatar_${pId}`, avatar);
    handleSavePlayerDetails(playerName, avatar);
  };

  const handleEquipTheme = (themeId: string) => {
    const pId = getActivePlayerId();
    setActiveTheme(themeId);
    localStorage.setItem(`arcade_active_theme_${pId}`, themeId);
  };

  const handleBuyStreakFreeze = async () => {
    if (stats.coins < 150) {
      alert("❌ Insufficient Coins! You need 150 coins to purchase a Streak Freeze.");
      return;
    }

    const nextStats = {
      ...stats,
      coins: stats.coins - 150,
      streakFreezes: stats.streakFreezes + 1
    };

    setStats(nextStats);
    saveStats(nextStats);

    const unlocked = getUnlockedAchievements();
    const action = { type: 'BUY_STREAK_FREEZE' };
    const newAchievements = evaluateAchievements(nextStats, null, unlocked, action);
    let combinedTrophies = unlocked;
    if (newAchievements.length > 0) {
      combinedTrophies = [...unlocked, ...newAchievements];
      setUnlockedAchievements(combinedTrophies);
      saveUnlockedAchievements(combinedTrophies);
      newAchievements.forEach(id => {
        const achObj = ACHIEVEMENTS.find(a => a.id === id);
        if (achObj) {
          handleUnlockToast(achObj);
        }
      });
    }

    if (activeSession) {
      try {
        const updated = await AuthService.sync(
          activeSession.username,
          getStats(),
          combinedTrophies,
          {
            nickname: playerName,
            avatar: activeAvatar,
            theme: activeTheme,
            unlockedAvatars,
            unlockedThemes
          }
        );
        setActiveSession(updated);
      } catch (err) {
        console.error('Failed to sync streak freeze purchase', err);
      }
    }
  };

  const handleBuyAvatar = async (emoji: string, price: number) => {
    if (unlockedAvatars.includes(emoji)) {
      handleEquipAvatar(emoji);
      if (activeSession) {
        try {
          const updated = await AuthService.sync(
            activeSession.username,
            getStats(),
            unlockedAchievements,
            {
              nickname: playerName,
              avatar: emoji,
              theme: activeTheme,
              unlockedAvatars,
              unlockedThemes
            }
          );
          setActiveSession(updated);
        } catch (err) {
          console.error('Failed to sync avatar equip', err);
        }
      }
      return;
    }

    if (stats.coins < price) {
      alert(`❌ Insufficient Coins! You need ${price} coins to buy this avatar.`);
      return;
    }

    const nextStats = {
      ...stats,
      coins: stats.coins - price
    };

    const nextUnlockedAvatars = Array.from(new Set([...unlockedAvatars, emoji]));
    const pId = getActivePlayerId();

    setStats(nextStats);
    saveStats(nextStats);
    setUnlockedAvatars(nextUnlockedAvatars);
    localStorage.setItem(`arcade_unlocked_avatars_${pId}`, JSON.stringify(nextUnlockedAvatars));
    setActiveAvatar(emoji);
    localStorage.setItem(`arcade_active_avatar_${pId}`, emoji);
    setPlayerAvatar(emoji);
    localStorage.setItem(`arcade_player_avatar_${pId}`, emoji);

    if (activeSession) {
      try {
        const updated = await AuthService.sync(
          activeSession.username,
          getStats(),
          unlockedAchievements,
          {
            nickname: playerName,
            avatar: emoji,
            theme: activeTheme,
            unlockedAvatars: nextUnlockedAvatars,
            unlockedThemes
          }
        );
        setActiveSession(updated);
      } catch (err) {
        console.error('Failed to sync avatar purchase', err);
      }
    }
  };

  const handleBuyTheme = async (themeId: string, price: number) => {
    if (unlockedThemes.includes(themeId)) {
      handleEquipTheme(themeId);
      if (activeSession) {
        try {
          const updated = await AuthService.sync(
            activeSession.username,
            getStats(),
            unlockedAchievements,
            {
              nickname: playerName,
              avatar: activeAvatar,
              theme: themeId,
              unlockedAvatars,
              unlockedThemes
            }
          );
          setActiveSession(updated);
        } catch (err) {
          console.error('Failed to sync theme equip', err);
        }
      }
      return;
    }

    if (stats.coins < price) {
      alert(`❌ Insufficient Coins! You need ${price} coins to unlock this theme.`);
      return;
    }

    const nextStats = {
      ...stats,
      coins: stats.coins - price
    };

    const nextUnlockedThemes = Array.from(new Set([...unlockedThemes, themeId]));
    const pId = getActivePlayerId();

    setStats(nextStats);
    saveStats(nextStats);
    setUnlockedThemes(nextUnlockedThemes);
    localStorage.setItem(`arcade_unlocked_themes_${pId}`, JSON.stringify(nextUnlockedThemes));
    setActiveTheme(themeId);
    localStorage.setItem(`arcade_active_theme_${pId}`, themeId);

    if (activeSession) {
      try {
        const updated = await AuthService.sync(
          activeSession.username,
          getStats(),
          unlockedAchievements,
          {
            nickname: playerName,
            avatar: activeAvatar,
            theme: themeId,
            unlockedAvatars,
            unlockedThemes: nextUnlockedThemes
          }
        );
        setActiveSession(updated);
      } catch (err) {
        console.error('Failed to sync theme purchase', err);
      }
    }
  };

  // Load custom list words on classic
  const selectCustomCategory = (list: FrontendCustomWordList) => {
    playClickSound();
    setSelectedCategory(list.name);
    
    const words = list.words;
    if (!words || words.length === 0) {
      alert('This word list has no words! Add words first.');
      return;
    }
    const randomWordItem = words[Math.floor(Math.random() * words.length)];
    
    setSecretWord(randomWordItem.word.toUpperCase().replace(/\s+/g, ''));
    setCategory(list.name);
    setHint(randomWordItem.hint);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
    setGameStatus('playing');
    setStartTime(Date.now());
    setActiveView('playing-classic');
  };

  const getDisplayWordLists = (): FrontendCustomWordList[] => {
    if (activeSession) {
      return activeSession.customWordLists || [];
    }
    const guestListsRaw = localStorage.getItem('arcade_hangman_guest_lists');
    if (guestListsRaw) {
      try {
        return JSON.parse(guestListsRaw) || [];
      } catch (e) {
        console.error('Failed to parse guest custom word lists', e);
      }
    }
    return [];
  };

  // Hooks moved to top of GameWrapper to eliminate Temporal Dead Zone initialization failures

  // Save Player Name & Avatar
  const handleSavePlayerDetails = (name: string, av: string) => {
    const pId = getActivePlayerId();
    setPlayerName(name);
    setPlayerAvatar(av);
    localStorage.setItem(`arcade_player_name_${pId}`, name);
    localStorage.setItem(`arcade_player_avatar_${pId}`, av);
  };

  // Toast auto-fade handler
  useEffect(() => {
    if (!activeToast) return;
    const timer = setTimeout(() => {
      setActiveToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [activeToast]);

  // Handle Query Parameters on Mount (e.g., custom challenges or multiplayer invites!)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const encrypted = params.get('word');
    const roomCode = params.get('room');

    if (roomCode) {
      // Direct join multiplayer
      setInitialRoomId(roomCode.toUpperCase());
      setActiveView('multiplayer');
    } else if (encrypted) {
      // Direct load custom challenge word
      const decoded = decryptSecretChallenge(encrypted);
      if (decoded) {
        setCustomGameData(decoded);
        setActiveView('custom-challenge');
        startCustomChallenge(decoded.word, decoded.category, decoded.hint);
      }
    }
  }, []);

  // Time Attack Countdown Timer
  useEffect(() => {
    if (activeView !== 'playing-time-attack' || gameStatus !== 'playing') return;

    if (timeAttackSeconds <= 0) {
      // Time up! End mode
      handleTimeAttackFinished();
      return;
    }

    const timer = setInterval(() => {
      setTimeAttackSeconds((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeAttackSeconds, activeView, gameStatus]);

  // Custom function to push a lovely trophy unlocked notification toast
  const handleUnlockToast = (achievement: Achievement, overrideStats?: UserStats) => {
    playSparkleSound();
    setActiveToast(achievement);
    // Add rewards to active state stats using freshest stats from localStorage
    const currentStats = overrideStats || getStats();
    const updatedStats = {
      ...currentStats,
      xp: currentStats.xp + (achievement.rarity === 'legendary' ? 100 : achievement.rarity === 'epic' ? 50 : 30),
      coins: currentStats.coins + (achievement.rarity === 'legendary' ? 40 : achievement.rarity === 'epic' ? 20 : 10)
    };
    setStats(updatedStats);
    saveStats(updatedStats);

    // Blast celebration confetti on legendary/epic achievements!
    if (achievement.rarity === 'legendary' || achievement.rarity === 'epic') {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 }
      });
    }
    return updatedStats;
  };

  const handleTriggerAchievementById = async (id: string) => {
    if (unlockedAchievements.includes(id)) return;

    const achObj = ACHIEVEMENTS.find(a => a.id === id);
    if (achObj) {
      const combined = [...unlockedAchievements, id];
      setUnlockedAchievements(combined);
      saveUnlockedAchievements(combined);

      const freshestStats = getStats();
      const updatedStats = handleUnlockToast(achObj, freshestStats);

      if (activeSession) {
        try {
          const updated = await AuthService.sync(
            activeSession.username,
            updatedStats,
            combined,
            {
              nickname: playerName,
              avatar: activeAvatar,
              theme: activeTheme,
              unlockedAvatars,
              unlockedThemes
            }
          );
          setActiveSession(updated);
        } catch (err) {
          console.error('Failed to sync trigger achievement', err);
        }
      }
    }
  };

  // Evaluate general milestones when stats modify
  const evaluateMilestones = (updatedStats: UserStats) => {
    setStats(updatedStats);
    saveStats(updatedStats);

    const unlocked = getUnlockedAchievements();
    const action = { type: 'STATS_CHANGE' };
    const newAchievements = evaluateAchievements(updatedStats, null, unlocked, action);
    if (newAchievements.length > 0) {
      const combined = [...unlocked, ...newAchievements];
      setUnlockedAchievements(combined);
      saveUnlockedAchievements(combined);
      newAchievements.forEach(id => {
        const achObj = ACHIEVEMENTS.find(a => a.id === id);
        if (achObj) {
          handleUnlockToast(achObj);
        }
      });
    }
  };

  // Launch Classic mode selection
  const selectClassicCategory = (catName: string) => {
    playClickSound();
    setSelectedCategory(catName);
    
    // Choose a random word in category
    const list = WORDS[catName];
    if (!list || list.length === 0) return;
    const randomWordItem = list[Math.floor(Math.random() * list.length)];
    
    setSecretWord(randomWordItem.word.toUpperCase().replace(/\s+/g, ''));
    setCategory(catName);
    setHint(randomWordItem.hint);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
    setGameStatus('playing');
    setStartTime(Date.now());
    setActiveView('playing-classic');
  };

  // Buy a hint using 20 coins
  const purchaseHint = async () => {
    if (stats.coins >= 20) {
      const updated = { ...stats, coins: stats.coins - 20 };
      setStats(updated);
      saveStats(updated);
      setShowHint(true);
      playSparkleSound();
      handleTriggerAchievementById('voc10'); // Buy a hint

      // Synchronize coin count server-side
      if (activeSession) {
        try {
          const updatedSession = await AuthService.sync(
            activeSession.username,
            getStats(),
            unlockedAchievements,
            {
              nickname: playerName,
              avatar: activeAvatar,
              theme: activeTheme,
              unlockedAvatars,
              unlockedThemes
            }
          );
          setActiveSession(updatedSession);
        } catch (e) {
          console.error('Failed to sync hint coins decrease', e);
        }
      }
    } else {
      alert("❌ Insufficient Coins! Hints cost 20🪙.");
    }
  };

  // Launch Custom Challenge (loaded from invite link)
  const startCustomChallenge = (word: string, cat: string, hintText: string) => {
    setSecretWord(word.toUpperCase().replace(/\s+/g, ''));
    setCategory(cat);
    setHint(hintText);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
    setGameStatus('playing');
    setStartTime(Date.now());
  };

  // Daily calendar word calculation
  const startDailyMatch = () => {
    playClickSound();
    
    // Flatten list and get consistent calendar daily word
    const allWords: WordItem[] = [];
    Object.keys(WORDS).forEach(cat => {
      WORDS[cat].forEach(item => {
        allWords.push({ ...item, category: cat });
      });
    });

    const dayOfYear = Math.floor(Date.now() / 86400000);
    const dayIndex = dayOfYear % allWords.length;
    const dailyItem = allWords[dayIndex];

    setSecretWord(dailyItem.word.toUpperCase().replace(/\s+/g, ''));
    setCategory((dailyItem as any).category || 'Daily Mystery');
    setHint(dailyItem.hint);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
    setGameStatus('playing');
    setStartTime(Date.now());
    setActiveView('playing-daily');
    handleTriggerAchievementById('ms3'); // Launch Daily Word
  };

  // Start Time Attack mode
  const startTimeAttack = () => {
    playClickSound();
    setTimeAttackSeconds(60);
    setTimeAttackScore(0);
    setTimeAttackSolves(0);
    setTimeAttackMultiplier(1);

    // Load first word
    const allCats = Object.keys(WORDS);
    const randomCat = allCats[Math.floor(Math.random() * allCats.length)];
    const list = WORDS[randomCat];
    const item = list[Math.floor(Math.random() * list.length)];

    setSecretWord(item.word.toUpperCase().replace(/\s+/g, ''));
    setCategory(randomCat);
    setHint(item.hint);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
    setGameStatus('playing');
    setStartTime(Date.now());
    setActiveView('playing-time-attack');
    handleTriggerAchievementById('sr1'); // Start Time Attack
  };

  // Solve a word in Time Attack and load next word immediately
  const solveTimeAttackWord = () => {
    playCorrectSound();
    confetti({
      particleCount: 30,
      angle: 60,
      spread: 55,
      origin: { x: 0 }
    });
    confetti({
      particleCount: 30,
      angle: 120,
      spread: 55,
      origin: { x: 1 }
    });

    // Score calculations
    const pts = 100 * timeAttackMultiplier;
    setTimeAttackScore((prev) => prev + pts);
    setTimeAttackSolves((prev) => prev + 1);

    // Increase multiplier
    setTimeAttackMultiplier((prev) => Math.min(prev + 1, 5));

    // Load next word
    const allCats = Object.keys(WORDS);
    const randomCat = allCats[Math.floor(Math.random() * allCats.length)];
    const list = WORDS[randomCat];
    const item = list[Math.floor(Math.random() * list.length)];

    setSecretWord(item.word.toUpperCase().replace(/\s+/g, ''));
    setCategory(randomCat);
    setHint(item.hint);
    setShowHint(false);
    setGuessedLetters([]);
    setMistakes(0);
  };

  // Time Attack time expired
  const handleTimeAttackFinished = async () => {
    playLoseSound();
    setGameStatus('lost');
    
    // Process Time Attack achievements & rewards
    const timeSpent = 60;
    const { coinsEarned, xpEarned } = recordWin(
      'TIME_ATTACK', 
      'Time Attack Sprint', 
      0, 
      timeSpent, 
      'time-attack', 
      timeAttackScore, 
      handleUnlockToast
    );

    setCoinsReward(coinsEarned);
    setXpReward(xpEarned);

    // Reload and Sync stats
    await handleStatsAndTrophyRefresh();
    setShowEduPopup(true);
  };

  // Core Guess key handler
  const handleKeySelect = (char: string) => {
    if (gameStatus !== 'playing') return;

    const key = char.toUpperCase();
    if (guessedLetters.includes(key)) return;

    const nextGuessed = [...guessedLetters, key];
    setGuessedLetters(nextGuessed);

    const isCorrect = secretWord.includes(key);

    if (isCorrect) {
      playCorrectSound();
      
      // Check if word is fully solved
      const isWon = secretWord.split('').every((l) => nextGuessed.includes(l));
      if (isWon) {
        if (activeView === 'playing-time-attack') {
          solveTimeAttackWord();
        } else {
          handleGameWon(nextGuessed);
        }
      }
    } else {
      playWrongSound();
      const nextMistakes = mistakes + 1;
      setMistakes(nextMistakes);

      // Check for Game Over (Loss)
      if (nextMistakes >= 6) {
        handleGameLost(nextGuessed);
      }
    }
  };

  // Process standard game solved
  const handleGameWon = async (finalGuesses: string[]) => {
    playVictorySound();
    setGameStatus('won');

    // Throw beautiful confetti
    confetti({
      particleCount: 150,
      spread: 80,
      origin: { y: 0.6 }
    });

    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    const mode = activeView === 'playing-daily' ? 'daily' : 'classic';

    const { coinsEarned, xpEarned } = recordWin(
      secretWord, 
      category, 
      mistakes, 
      timeSpent, 
      mode, 
      undefined, 
      handleUnlockToast
    );

    setCoinsReward(coinsEarned);
    setXpReward(xpEarned);

    // Reload and Sync stats
    await handleStatsAndTrophyRefresh();
    setShowEduPopup(true);
  };

  // Process standard game failed
  const handleGameLost = async (finalGuesses: string[]) => {
    playLoseSound();
    setGameStatus('lost');

    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    const mode = activeView === 'playing-daily' ? 'daily' : 'classic';

    const { coinsEarned, xpEarned } = recordLoss(
      secretWord, 
      finalGuesses, 
      timeSpent, 
      mode, 
      handleUnlockToast
    );

    setCoinsReward(coinsEarned);
    setXpReward(xpEarned);

    // Reload and Sync stats
    await handleStatsAndTrophyRefresh();
    setShowEduPopup(true);
  };

  // Create Challenge Invite link
  const generateChallengeUrl = (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    
    const word = refWord.trim().toUpperCase();
    if (!word || !/^[A-Z]+$/.test(word)) {
      alert("Please enter a valid word containing alphabet letters only!");
      return;
    }

    const payload = encryptSecretChallenge(word, refCategory, refHint);
    if (payload) {
      const url = `${window.location.origin}/?word=${payload}`;
      setChallengeLink(url);
      setLinkCopied(false);
      handleTriggerAchievementById('sec10'); // Generate custom challenge link
    }
  };

  // Copy referral URL
  const copyChallengeUrl = () => {
    playClickSound();
    navigator.clipboard.writeText(challengeLink).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  const currentLevelInfo = calculateLevelAndProgress(stats.xp);
  const selectedThemeObj = THEMES.find(t => t.id === activeTheme) || THEMES[0];

  return (
    <div className={`min-h-screen ${selectedThemeObj.bodyBg} ${selectedThemeObj.textPrimary} font-sans flex flex-col relative overflow-x-hidden overflow-y-auto pb-10`}>
      
      {/* Dynamic Animated background speed lines for high-energy arcade pop! */}
      <div className={`absolute inset-0 opacity-[0.08] pointer-events-none bg-[linear-gradient(to_right,#121212_2px,transparent_2px),linear-gradient(to_bottom,#121212_2px,transparent_2px)] bg-[size:32px_32px] z-0 ${activeTheme !== 'classic' ? 'invert' : ''}`}></div>
      
      {/* Speed lines running diagonally */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-10 z-0">
        <div className="absolute top-1/4 left-0 w-96 h-2 bg-white rounded-full -rotate-45 transform -translate-x-32 animate-pulse"></div>
        <div className="absolute top-2/3 right-0 w-80 h-3 bg-white rounded-full -rotate-45 transform translate-x-32 animate-pulse delay-700"></div>
        <div className="absolute top-10 right-1/4 w-48 h-1 bg-white rounded-full -rotate-45 animate-pulse delay-300"></div>
      </div>

      {/* ----------------- TOP HUB HEADER HUD ----------------- */}
      <header className="w-full max-w-6xl mx-auto px-4 pt-4 pb-1 relative z-30">
        <div className={`${selectedThemeObj.cardBg} border-3 ${selectedThemeObj.borderClass} rounded-2xl p-3 sm:p-4 ${selectedThemeObj.shadowClass} flex flex-col sm:flex-row items-center justify-between gap-3 select-none`}>
          
          {/* Level Badge and XP tracker */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#ff3385] to-[#ff3a3a] border-2 border-[#121212] shadow-[2px_2px_0px_#121212] flex flex-col items-center justify-center shrink-0">
              <span className="text-[9px] font-black text-white leading-none uppercase">LVL</span>
              <span className="text-xl font-black text-[#ffeb3b] leading-none mt-0.5">{currentLevelInfo.level}</span>
            </div>
            
            <div className="min-w-[120px] sm:min-w-[150px]">
              <div className="flex justify-between text-[10px] font-black uppercase text-gray-500">
                <span>XP Progress</span>
                <span>{stats.xp} XP</span>
              </div>
              <div className="w-full h-3 bg-gray-100 border border-[#121212] rounded-full overflow-hidden mt-1 relative">
                <div 
                  className="h-full bg-gradient-to-r from-amber-400 to-yellow-300 border-r border-[#121212] transition-all duration-300" 
                  style={{ width: `${currentLevelInfo.progressPercentage}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Slanted Title */}
          <div 
            onClick={() => { playClickSound(); setActiveView('home'); }}
            className="cursor-pointer text-center group hover:scale-105 transition-all"
          >
            <h1 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider skew-x-[-8deg] px-4 py-1.5 bg-[#ff3a3a] border-2 border-[#121212] shadow-[3px_3px_0px_#121212] inline-block relative overflow-hidden">
              <span className="absolute inset-0 bg-white/10 skew-x-12 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></span>
              Arcade Hangman 🎮
            </h1>
          </div>

          {/* Wallet and Streak Flames */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {/* Streak flame */}
            <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] ${
              stats.currentStreak > 0 ? 'bg-orange-100' : 'bg-gray-100'
            }`}>
              <Flame className={`w-5 h-5 ${stats.currentStreak > 0 ? 'text-orange-500 fill-orange-400 animate-pulse' : 'text-gray-400'}`} />
              <span className="font-black text-xs">{stats.currentStreak} Day Streak</span>
            </div>

            {/* Coin count */}
            <div className="flex items-center gap-1 bg-yellow-50 px-3 py-1.5 rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212]">
              <span className="text-sm">🪙</span>
              <span className="font-black text-xs text-amber-600">{stats.coins}</span>
            </div>

            {/* Dashboard open */}
            <button
              onClick={() => { playClickSound(); setDrawerOpen(true); }}
              className="p-2 bg-[#006699] hover:bg-[#0081c3] text-white border-2 border-[#121212] rounded-xl shadow-[2px_2px_0px_#121212] active:translate-y-[2px] active:shadow-[0px_0px_0px_#121212] transition-all cursor-pointer"
            >
              <Trophy className="w-5 h-5 text-yellow-300 fill-yellow-200" />
            </button>
          </div>

        </div>
      </header>

      {/* ----------------- CORE INTERACTIVE PANELS ----------------- */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6 flex items-center justify-center relative z-10">
        
        {/* VIEW 1: HOME PANEL */}
        {activeView === 'home' && (
          <div className="w-full flex flex-col items-center gap-8">
            
            {/* Mascot Banner sticker card */}
            <div className="bg-white border-4 border-[#121212] rounded-3xl p-6 shadow-[8px_8px_0px_#121212] w-full max-w-2xl relative select-none">
              <div className="absolute top-2 right-2 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                V0.9 PRE-RELEASE
              </div>

              <div className="flex flex-col md:flex-row items-center gap-6">
                {/* Cute Animated Mascot Box */}
                <div className="w-32 h-32 rounded-2xl bg-[#ffeb3b] border-3 border-[#121212] shadow-[4px_4px_0px_#121212] flex flex-col items-center justify-center shrink-0 relative animate-bounce overflow-hidden">
                  <div className="absolute top-1.5 left-1.5 w-6 h-1 bg-white rounded-full opacity-50"></div>
                  {/* Big cute cartoon glasses */}
                  <div className="flex gap-2">
                    <div className="w-8 h-8 rounded-full border-2 border-[#121212] bg-[#5ae0ff] flex items-center justify-center">
                      <div className="w-2.5 h-2.5 bg-[#121212] rounded-full"></div>
                    </div>
                    <div className="w-8 h-8 rounded-full border-2 border-[#121212] bg-[#5ae0ff] flex items-center justify-center">
                      <div className="w-2.5 h-2.5 bg-[#121212] rounded-full"></div>
                    </div>
                  </div>
                  {/* Shy smile */}
                  <svg viewBox="0 0 30 30" className="w-8 h-5" fill="none">
                    <path d="M 10 15 Q 15 20 20 15" stroke="#121212" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  <span className="text-[10px] uppercase font-black text-gray-600 tracking-wider mt-1.5">Hangy Bot</span>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <h2 className="text-2xl sm:text-3xl font-black text-[#121212] tracking-wider uppercase leading-none">
                    Unleash Your Words!
                  </h2>
                  <p className="text-xs text-gray-500 font-bold mt-2 leading-relaxed">
                    Welcome to the ultimate arcade word guesser! Earn XP and coins to unlock 100 achievements, buy streak freezes, and duel friends in party rooms!
                  </p>

                  {/* Arcade Passport Split CTA Banner */}
                  <div className="mt-4 bg-[#5ae0ff]/10 border-2 border-[#121212] rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-left">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl animate-pulse">🎮</span>
                      <div>
                        <div className="text-[10px] uppercase font-black text-[#ff3a3a] tracking-wider">YOUR ARCADE PASSPORT</div>
                        <div className="text-[11px] font-bold text-gray-600 leading-tight">Track stats, equip avatars & save progress</div>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => { playClickSound(); setDrawerOpen(true); }}
                      className="w-full sm:w-auto px-4 py-2 bg-[#ffeb3b] hover:bg-[#ffd600] text-[#121212] font-black text-xs uppercase tracking-wider rounded-lg border-2 border-[#121212] shadow-[2px_2px_0px_#121212] hover:scale-[1.03] active:translate-y-[1px] active:shadow-[1px_1px_0px_#121212] transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 select-none"
                    >
                      <span>Player Profile</span>
                      <span className="text-sm">🚀</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Game Modes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
              
              {/* Classic Mode */}
              <button
                onClick={() => { playClickSound(); setActiveView('classic-selection'); }}
                className="bg-white border-3 border-[#121212] rounded-2xl p-5 shadow-[4px_4px_0px_#121212] hover:scale-[1.03] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all text-left flex gap-4 items-start select-none cursor-pointer"
              >
                <div className="p-3 bg-[#ff3a3a]/20 border-2 border-[#121212] text-[#ff3a3a] rounded-xl shrink-0">
                  <Play className="w-6 h-6 fill-[#ff3a3a]" />
                </div>
                <div>
                  <h3 className="font-black text-base uppercase tracking-wide">Classic Arcade</h3>
                  <p className="text-xs text-gray-500 font-bold mt-1 leading-normal">
                    Select custom categories, buy hints with coins, and play at your own speed!
                  </p>
                </div>
              </button>

              {/* Time Attack */}
              <button
                onClick={startTimeAttack}
                className="bg-white border-3 border-[#121212] rounded-2xl p-5 shadow-[4px_4px_0px_#121212] hover:scale-[1.03] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all text-left flex gap-4 items-start select-none cursor-pointer"
              >
                <div className="p-3 bg-[#006699]/20 border-2 border-[#121212] text-[#006699] rounded-xl shrink-0">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-base uppercase tracking-wide">Time Attack Sprint</h3>
                  <p className="text-xs text-gray-500 font-bold mt-1 leading-normal">
                    60-second adrenalized speedrun solving word after word! Combos multiply scores!
                  </p>
                </div>
              </button>

              {/* Daily Word */}
              <button
                onClick={startDailyMatch}
                className="bg-white border-3 border-[#121212] rounded-2xl p-5 shadow-[4px_4px_0px_#121212] hover:scale-[1.03] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all text-left flex gap-4 items-start select-none cursor-pointer"
              >
                <div className="p-3 bg-[#4caf50]/20 border-2 border-[#121212] text-[#4caf50] rounded-xl shrink-0">
                  <Calendar className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-base uppercase tracking-wide">Daily Word</h3>
                  <p className="text-xs text-gray-500 font-bold mt-1 leading-normal">
                    One global shared word per day. Keeps your high daily streaks active!
                  </p>
                </div>
              </button>

              {/* Multiplayer Arena */}
              <button
                onClick={() => { playClickSound(); setActiveView('multiplayer'); }}
                className="bg-white border-3 border-[#121212] rounded-2xl p-5 shadow-[4px_4px_0px_#121212] hover:scale-[1.03] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all text-left flex gap-4 items-start select-none cursor-pointer"
              >
                <div className="p-3 bg-[#ff3385]/20 border-2 border-[#121212] text-[#ff3385] rounded-xl shrink-0">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-base uppercase tracking-wide">Multiplayer Arena</h3>
                  <p className="text-xs text-gray-500 font-bold mt-1 leading-normal">
                    Create rooms with invite codes, chat live, react with bleeps & bouncy emojis!
                  </p>
                </div>
              </button>

            </div>

            {/* Referral / Challenge link creator card */}
            <div className="bg-white border-3 border-[#121212] rounded-2xl p-5 shadow-[4px_4px_0px_#121212] w-full max-w-2xl">
              <h3 className="font-black text-sm uppercase tracking-wide text-gray-400 mb-3 flex items-center gap-1">
                <Share2 className="w-4 h-4 text-[#006699]" />
                Challenge a Friend! (Custom Referral links)
              </h3>
              
              <form onSubmit={generateChallengeUrl} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex flex-col gap-1 text-left">
                  <label className="text-[10px] font-black text-gray-400 uppercase">Secret Word</label>
                  <input
                    type="password"
                    placeholder="E.G. VALHALLA"
                    value={refWord}
                    onChange={(e) => setRefWord(e.target.value)}
                    className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 font-bold text-xs focus:outline-none focus:border-[#ff3a3a] uppercase"
                  />
                </div>

                <div className="flex flex-col gap-1 text-left">
                  <label className="text-[10px] font-black text-gray-400 uppercase">Custom Hint</label>
                  <input
                    type="text"
                    placeholder="The Viking Hall"
                    value={refHint}
                    onChange={(e) => setRefHint(e.target.value)}
                    className="bg-gray-50 border border-gray-300 rounded-lg px-3 py-1.5 font-bold text-xs focus:outline-none focus:border-[#ff3a3a]"
                  />
                </div>

                <div className="flex flex-col gap-1 justify-end">
                  <button
                    type="submit"
                    className="py-2.5 bg-[#006699] hover:bg-[#007cc0] text-white font-black text-xs uppercase rounded-lg border border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[1px] cursor-pointer"
                  >
                    Generate Challenge Link
                  </button>
                </div>
              </form>

              {challengeLink && (
                <div className="mt-4 p-3 bg-green-50 border-2 border-[#4caf50]/50 rounded-xl flex items-center justify-between gap-3 animate-pulse">
                  <span className="text-[10px] font-bold text-green-800 break-all select-all font-mono">
                    {challengeLink}
                  </span>
                  <button
                    onClick={copyChallengeUrl}
                    className="px-3 py-1.5 bg-green-500 hover:bg-green-600 text-white font-black text-[10px] uppercase rounded border border-black flex gap-1 items-center shrink-0 cursor-pointer"
                  >
                    {linkCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {linkCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>

            {/* SEO Content Block */}
            <div className="bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] w-full max-w-6xl mx-auto text-left flex flex-col gap-4 text-[#121212]">
              <h2 className="text-xl font-black uppercase tracking-wide border-b-2 border-gray-100 pb-2">
                Play the Ultimate Hangman Game Online: Fun, Free, and Educational!
              </h2>
              <p className="text-xs text-gray-500 font-bold leading-relaxed">
                Welcome to <strong className="text-black">Hangy</strong>, the ultimate destination to play the classic <strong className="text-black">hangman game</strong> in a modern, features-packed arcade style. Whether you are looking for a <strong className="text-black">free hangman game</strong> to pass the time, want to test your vocabulary, or need an engaging <strong className="text-black">online hangman game</strong> to play with friends, our platform has you covered. By combining the traditional mechanics of the paper-and-pencil game with digital upgrades like multiplayer lobbies, live chat, custom challenges, and a database of over 1,200 curated words, we have created the most complete and customizable word guessing experience on the web. It is fully responsive, which means you can play seamlessly on your desktop, tablet, or mobile phone.
              </p>

              <h3 className="font-black text-sm uppercase tracking-wide text-gray-700">
                Why Choose Our Online Hangman Game?
              </h3>
              <p className="text-xs text-gray-500 font-bold leading-relaxed">
                Our web app is designed to provide hours of fun while remaining completely free and accessible. It serves as a fantastic <strong className="text-black">hangman game for kids</strong> looking to improve their spelling and expand their vocabulary, as well as a brain-teasing challenge for adults. Here is what makes our game stand out:
              </p>
              <ul className="list-disc list-inside text-xs text-gray-500 font-bold leading-relaxed flex flex-col gap-1.5 ml-2">
                <li>
                  <strong className="text-black">Massive Word Database:</strong> We features 30 distinct categories, each containing at least 40 unique words. From science and geography to pop culture and hardcore vocabulary, you will never run out of puzzles to solve.
                </li>
                <li>
                  <strong className="text-black">Real-time Multiplayer Arena:</strong> Do you want to challenge friends or family? Create a private room, share your invite code, and compete in real-time. With built-in live chat and emoji reactions, it is the perfect game night companion.
                </li>
                <li>
                  <strong className="text-black">Custom Hangman Game Creator:</strong> You can easily create a <strong className="text-black">custom hangman game</strong> by typing in your own secret word and hint. Share the encrypted link with anyone and see if they can crack your puzzle!
                </li>
                <li>
                  <strong className="text-black">Interactive Achievements & Locker:</strong> Earn coins and experience points (XP) as you play to unlock over 100 achievements. Spend your hard-earned coins in the shop to purchase helpful hints or custom cosmetic themes and avatars.
                </li>
              </ul>

              <h3 className="font-black text-sm uppercase tracking-wide text-gray-700">
                A Fantastic Hangman Game for Kids and Students
              </h3>
              <p className="text-xs text-gray-500 font-bold leading-relaxed">
                Word games are celebrated for their cognitive benefits, and our platform is an excellent educational tool. As a <strong className="text-black">hangman game for kids</strong>, it helps children build letter-sound associations, identify spelling patterns, and discover new concepts. We have dedicated kid-friendly categories such as <em className="not-italic text-black">Kids (Easy)</em>, <em className="not-italic text-black">Kids (8-10)</em>, and <em className="not-italic text-black">Kids (11+)</em> to ensure appropriate difficulty levels. Additionally, specialized lists like <em className="not-italic text-black">Chemistry</em> and <em className="not-italic text-black">SAT/GRE Prep</em> offer high-value study aids for older students and language learners alike. By learning through play, students retain spelling rules better and develop a love for linguistics.
              </p>

              <h3 className="font-black text-sm uppercase tracking-wide text-gray-700">
                Tips to Win Every Hangman Game
              </h3>
              <p className="text-xs text-gray-500 font-bold leading-relaxed">
                If you want to keep your daily streaks active and climb the leaderboards, keep these strategic tips in mind:
              </p>
              <ul className="list-disc list-inside text-xs text-gray-500 font-bold leading-relaxed flex flex-col gap-1.5 ml-2">
                <li>
                  <strong className="text-black">Start with Vowels:</strong> Vowels like <em className="not-italic text-black">E</em>, <em className="not-italic text-black">A</em>, <em className="not-italic text-black">O</em>, and <em className="not-italic text-black">I</em> are the most common letters in the English language. Revealing these early helps outline the word's structure and gives you clues about syllable count.
                </li>
                <li>
                  <strong className="text-black">Look for Common Consonants:</strong> Letters like <em className="not-italic text-black">T</em>, <em className="not-italic text-black">S</em>, <em className="not-italic text-black">N</em>, <em className="not-italic text-black">R</em>, and <em className="not-italic text-black">H</em> are statistically highly frequent.
                </li>
                <li>
                  <strong className="text-black">Use the Hint Wisely:</strong> Stuck on a tricky word? Spend 20 coins to unlock the hint panel. It provides the definition or trivia clue, which is often enough to solve the puzzle.
                </li>
                <li>
                  <strong className="text-black">Buy a Streak Freeze:</strong> If you cannot play today, purchase a Streak Freeze from the shop for 150 coins to save your daily game progress.
                </li>
              </ul>

              <h3 className="font-black text-sm uppercase tracking-wide text-gray-700">
                Learn the History of the Word Guesser Game
              </h3>
              <p className="text-xs text-gray-500 font-bold leading-relaxed">
                The origins of the <strong className="text-black">hangman game</strong> date back to the Victorian era in the nineteenth century, where it was referred to as "Gallows" or "The Game of Hangman". Over the generations, it evolved into a beloved classroom activity because it required nothing more than paper, pencil, and a quick mind. Today, we bring this classic tradition into the digital age. By adding interactive audio effects, customizable avatars, and high-performance server synchronization, we have preserved the nostalgia of the original game while making it more engaging for the modern generation of players.
              </p>
              <p className="text-xs text-gray-500 font-bold leading-relaxed border-t border-gray-100 pt-3">
                Enjoy a fully optimized, responsive, and secure gaming experience on any device. Start playing today and find out why this is the favorite <strong className="text-black">free hangman game</strong> for word puzzle lovers worldwide!
              </p>
            </div>

            {/* Visual FAQ Card */}
            <div className="bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] w-full max-w-6xl mx-auto text-left flex flex-col gap-4 text-[#121212]">
              <h2 className="text-xl font-black uppercase tracking-wide border-b-2 border-gray-100 pb-2">
                Frequently Asked Questions (FAQ)
              </h2>
              
              <div className="flex flex-col gap-3">
                {[
                  {
                    q: "What is Hangman game?",
                    a: "Hangman is a classic word-guessing game where one player (or the computer) thinks of a secret word, and the other player tries to guess it by suggesting letters. Each incorrect guess results in drawing one part of a stick figure of a hanging man. The game ends when the word is fully solved or the stick figure is completely drawn."
                  },
                  {
                    q: "Is Hangman game offensive?",
                    a: "While the historical visual of a hanging figure has drawn scrutiny in some modern educational contexts, the game is widely understood as a benign vocabulary and spelling exercise. On our platform, we focus entirely on the educational, retro-arcade gameplay, using a modern visual design that is fun and safe for players of all ages."
                  },
                  {
                    q: "Is Hangman completely free to play here?",
                    a: "Yes! You can play our Hangman game online completely for free. There are no paywalls, subscriptions, or hidden charges. You can enjoy single-player classic modes, time attack sprints, daily word challenges, and multiplayer rooms with friends for free."
                  },
                  {
                    q: "Where did the game Hangman come from?",
                    a: "The exact origins of Hangman are obscure, but it is believed to have originated in the Victorian era in the nineteenth century. It was first described in Alice Bertha Gomme's book 'Traditional Games of England, Scotland, and Ireland' in 1894 under the name 'Birds, Beasts, and Fishes' or 'Gallows'."
                  },
                  {
                    q: "How to play Hangman game?",
                    a: "To play Hangman, select a word category. You will see a series of blank slots representing the letters of the secret word. Guess letters one by one. If a guessed letter is in the word, it will be revealed in its correct positions. If it is not, a mistake is recorded. Try to solve the word before running out of allowed mistakes!"
                  },
                  {
                    q: "How does a Hangman game work?",
                    a: "In our digital Hangman game, the backend server randomly selects a word from your chosen category. The frontend renders blank placeholders for each letter. When you click a letter on the virtual keyboard, the app checks if the letter is present in the secret word. Correct guesses fill the blanks, and incorrect guesses update the gallows state."
                  },
                  {
                    q: "When was the game Hangman invented?",
                    a: "Although similar word games existed earlier, the specific pen-and-paper game of Hangman with the gallows illustration was popular by the late nineteenth century (around the 1890s) in England and Europe, and later featured in educational books in the early twentieth century."
                  },
                  {
                    q: "How to play Hangman game rules?",
                    a: "The rules of Hangman are simple: 1. The word must be guessed letter by letter. 2. Each correct guess reveals all instances of that letter. 3. Each incorrect guess adds to the mistake count (and draws a part of the hangman figure). 4. Guessing the full word before exceeding the maximum allowed mistakes yields a win. 5. Exceeding the maximum allowed mistakes yields a loss."
                  },
                  {
                    q: "What is the best first guess in Hangman?",
                    a: "The best first guess in Hangman is statistically the vowel E, as it is the most frequently occurring letter in the English language. Other great starting letters include the vowels A and O, and common consonants like T, S, and R."
                  },
                  {
                    q: "How many mistakes are allowed in Hangman?",
                    a: "In our Hangman game, players are allowed a maximum of 6 mistakes. Each incorrect letter guess represents one of the six parts of the gallows/stick-figure drawing (head, torso, left arm, right arm, left leg, right leg)."
                  },
                  {
                    q: "What is the hardest word to guess in the Hangman game?",
                    a: "The hardest words to guess in Hangman are typically short words with uncommon letters (like J, Q, X, Z) and very few vowels. Words like JAZZ, SPHINX, SYZYGY, and LYMPH are famously difficult because they lack common vowels or follow unusual letter patterns."
                  }
                ].map((faq, index) => (
                  <details key={index} className="group border-2 border-[#121212] rounded-xl p-4 bg-gray-50/10 [&_summary::-webkit-details-marker]:hidden">
                    <summary className="flex items-center justify-between cursor-pointer focus:outline-none">
                      <h3 className="font-black text-sm uppercase tracking-wide text-gray-800 flex items-center gap-2">
                        <span className="text-[#ff3a3a] font-mono">Q.</span>
                        {faq.q}
                      </h3>
                      <span className="transition-transform duration-300 group-open:-rotate-180 shrink-0">
                        <svg fill="none" height="24" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24" width="24" className="w-4 h-4 text-gray-500"><path d="M6 9l6 6 6-6"></path></svg>
                      </span>
                    </summary>
                    <p className="mt-3 text-xs text-gray-500 font-bold leading-relaxed border-t border-gray-100 pt-3">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* VIEW 2: CATEGORY SELECTION */}
        {activeView === 'classic-selection' && (
          <div className={`w-full max-w-2xl ${selectedThemeObj.cardBg} border-4 ${selectedThemeObj.borderClass} rounded-3xl p-6 ${selectedThemeObj.shadowClass} flex flex-col gap-5 animate-[bounce_0.35s_ease-out]`}>
            <div className="flex items-center gap-3 border-b-2 border-gray-100 pb-3">
              <button
                onClick={() => { playClickSound(); setActiveView('home'); }}
                className={`p-1.5 rounded-lg border-2 ${selectedThemeObj.borderClass} hover:bg-gray-100/10 cursor-pointer`}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div>
                <h2 className="text-xl font-black uppercase tracking-wide">Choose Your Category</h2>
                <p className="text-xs text-gray-400 font-bold">Hints cost 20🪙 per puzzle. Complete to win level XP!</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[350px] overflow-y-auto p-1">
              {Object.keys(WORDS).map((cat) => (
                <button
                  key={cat}
                  onClick={() => selectClassicCategory(cat)}
                  className={`p-4 bg-gray-50/5 hover:bg-gradient-to-r hover:from-[#ff3a3a]/10 hover:to-[#ff3385]/10 border-2 ${selectedThemeObj.borderClass} rounded-xl font-black text-sm uppercase tracking-wider text-left flex justify-between items-center ${selectedThemeObj.shadowClass} hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer`}
                >
                  <span>{cat}</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </button>
              ))}

              {/* Custom Word Lists Playable Buttons */}
              {getDisplayWordLists().map((list) => (
                <button
                  key={list.id}
                  onClick={() => selectCustomCategory(list)}
                  className={`p-4 bg-[#ffeb3b]/10 hover:bg-[#ffeb3b]/20 border-2 border-dashed ${selectedThemeObj.borderClass} rounded-xl font-black text-sm uppercase tracking-wider text-left flex justify-between items-center ${selectedThemeObj.shadowClass} hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer`}
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <BookOpen className="w-4 h-4 text-sky-500 shrink-0" />
                    {list.name}
                  </span>
                  <Play className="w-3.5 h-3.5 text-sky-500 fill-sky-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* VIEW 3: PLAYING CLASSIC / DAILY / CUSTOM CHALLENGE */}
        {(activeView === 'playing-classic' || activeView === 'playing-daily' || activeView === 'custom-challenge') && (
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* Left Col (Gallows + status HUD) */}
            <div className="md:col-span-5 flex flex-col items-center gap-4">
              <Gallows mistakes={mistakes} maxMistakes={6} />
              
              {/* Back Button / Give up */}
              <button
                onClick={() => { playClickSound(); setActiveView('home'); }}
                className="w-full py-2.5 bg-white border-2 border-[#121212] hover:bg-gray-50 font-black text-xs uppercase tracking-wider rounded-xl shadow-[2px_2px_0px_#121212] transition-all cursor-pointer"
              >
                Back to Arcade Home
              </button>
            </div>

            {/* Right Col (Letters slots + Keyboard) */}
            <div className="md:col-span-7 flex flex-col gap-6 items-center">
              
              {/* Info panel */}
              <div className="w-full bg-white border-3 border-[#121212] rounded-2xl p-4 shadow-[4px_4px_0px_#121212] flex flex-col items-center justify-center relative">
                <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest bg-gray-100 border px-2.5 py-0.5 rounded-full shadow-[1px_1px_0px_#121212]">
                  {activeView === 'playing-daily' ? '📅 DAILY CHALLENGE WORD' : `Category: ${category}`}
                </span>

                {/* Secret slots */}
                <div className="flex flex-wrap gap-2.5 justify-center mt-6 select-none">
                  {secretWord.split('').map((char, index) => {
                    const isRevealed = guessedLetters.includes(char);
                    return (
                      <div
                        key={index}
                        className={`w-[24px] h-[32px] min-[375px]:w-[32px] min-[375px]:h-[40px] sm:w-11 sm:h-13 border-2 border-[#121212] rounded-xl flex items-center justify-center font-black text-xs min-[375px]:text-lg sm:text-2xl shadow-[2px_2px_0px_#121212] transition-all select-none ${
                          isRevealed 
                            ? 'bg-green-400 text-white animate-[bounce_0.25s_ease-out]' 
                            : 'bg-white text-transparent border-dashed'
                        }`}
                      >
                        {isRevealed ? char : ''}
                      </div>
                    );
                  })}
                </div>

                {/* Hint panel drawer */}
                <div className="mt-6 w-full text-center">
                  {showHint ? (
                    <div className="p-3 bg-yellow-50 border-2 border-dashed border-[#ffeb3b] rounded-xl font-bold text-xs text-[#121212] animate-pulse">
                      💡 HINT: {hint}
                    </div>
                  ) : (
                    <button
                      onClick={purchaseHint}
                      className="px-4 py-2 bg-yellow-400 hover:bg-yellow-500 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] hover:scale-[1.03] active:translate-y-[1px] cursor-pointer"
                    >
                      Buy Hint (Costs 20🪙)
                    </button>
                  )}
                </div>
              </div>

              {/* Keyboard component */}
              <Keyboard
                guessedLetters={guessedLetters}
                correctLetters={secretWord.split('').filter((l) => guessedLetters.includes(l))}
                incorrectLetters={guessedLetters.filter((l) => !secretWord.includes(l))}
                onKeySelect={handleKeySelect}
                disabled={gameStatus !== 'playing'}
              />

            </div>

          </div>
        )}

        {/* VIEW 4: PLAYING TIME ATTACK */}
        {activeView === 'playing-time-attack' && (
          <div className="w-full max-w-4xl flex flex-col gap-6 items-center">
            {/* Time Attack HUD panel */}
            <div className="w-full bg-white border-3 border-[#121212] rounded-2xl p-4 shadow-[4px_4px_0px_#121212] flex flex-col sm:flex-row items-center justify-between gap-4 select-none">
              
              {/* Countdown */}
              <div className="flex items-center gap-2">
                <Clock className="w-6 h-6 text-[#ff3a3a] animate-bounce" />
                <div>
                  <div className="text-[9px] font-black uppercase text-gray-400">TIME RUNNING</div>
                  <div className={`text-2xl font-black ${timeAttackSeconds < 15 ? 'text-[#ff3a3a] animate-pulse scale-105' : 'text-[#121212]'}`}>
                    {timeAttackSeconds} Seconds
                  </div>
                </div>
              </div>

              {/* Score combo info */}
              <div className="flex items-center gap-2 bg-[#5ae0ff]/20 border border-[#121212] rounded-xl px-4 py-2">
                <div>
                  <div className="text-[9px] font-black uppercase text-gray-500">COMBO MULTIPLIER</div>
                  <div className="text-xl font-black text-[#006699] flex items-center gap-1">
                    <Star className="w-5 h-5 fill-[#006699]" />
                    {timeAttackMultiplier}X
                  </div>
                </div>
              </div>

              {/* Solves Count */}
              <div>
                <div className="text-[9px] font-black uppercase text-gray-400">Puzzles Solved</div>
                <div className="text-xl font-black text-[#4caf50]">{timeAttackSolves} solved</div>
              </div>

              {/* Current points */}
              <div>
                <div className="text-[9px] font-black uppercase text-gray-400">ATTACK SCORE</div>
                <div className="text-2xl font-black text-amber-500">{timeAttackScore} pts</div>
              </div>

            </div>

            {/* Visual Word Slots */}
            <div className="w-full bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] flex flex-col items-center">
              <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Time Attack Category: {category}</span>
              
              <div className="flex flex-wrap gap-2 justify-center mt-4">
                {secretWord.split('').map((char, index) => {
                  const isRevealed = guessedLetters.includes(char);
                  return (
                    <div
                      key={index}
                      className={`w-[24px] h-[32px] min-[375px]:w-[32px] min-[375px]:h-[40px] sm:w-11 sm:h-13 border-2 border-[#121212] rounded-xl flex items-center justify-center font-black text-xs min-[375px]:text-lg sm:text-2xl shadow-[2px_2px_0px_#121212] transition-all select-none ${
                        isRevealed 
                          ? 'bg-green-400 text-white' 
                          : 'bg-white text-transparent border-dashed'
                      }`}
                    >
                      {isRevealed ? char : ''}
                    </div>
                  );
                })}
              </div>

              {/* Small mistakes indicator */}
              <div className="mt-5 text-xs font-black uppercase text-gray-500">
                Pity Mistakes: <span className="text-[#ff3a3a]">{mistakes}</span> / 6
              </div>
            </div>

            {/* Keyboard component */}
            <Keyboard
              guessedLetters={guessedLetters}
              correctLetters={secretWord.split('').filter((l) => guessedLetters.includes(l))}
              incorrectLetters={guessedLetters.filter((l) => !secretWord.includes(l))}
              onKeySelect={handleKeySelect}
              disabled={gameStatus !== 'playing'}
            />

            <button
              onClick={() => { playClickSound(); setActiveView('home'); }}
              className="px-6 py-2.5 bg-white border-2 border-[#121212] hover:bg-gray-50 text-xs font-black uppercase tracking-wider rounded-xl shadow-[2px_2px_0px_#121212] cursor-pointer"
            >
              Forfeit Time Attack
            </button>

          </div>
        )}

        {/* VIEW 5: MULTIPLAYER LOBBY ARENA */}
        {activeView === 'multiplayer' && (
          <MultiplayerLobby
            playerId={playerId}
            playerName={playerName}
            playerAvatar={playerAvatar}
            initialRoomId={initialRoomId}
            onLeave={() => { playClickSound(); setActiveView('home'); }}
            triggerAchievement={handleTriggerAchievementById}
          />
        )}

      </main>

      {/* ----------------- MODAL POPUPS AND SLIDING DRAWERS ----------------- */}
      
      {/* 1. Full Achievements Drawer (Profile Locker) */}
      <AchievementsDrawer
        isOpen={drawerOpen}
        onClose={() => { playClickSound(); setDrawerOpen(false); }}
        stats={stats}
        onStatsChange={async (newStats) => {
          setStats(newStats);
          evaluateMilestones(newStats);
          if (activeSession) {
            saveUserStats(activeSession.id, newStats);
            try {
              const freshTrophies = getUnlockedAchievements();
              const updated = await AuthService.sync(
                activeSession.username,
                newStats,
                freshTrophies,
                {
                  nickname: playerName,
                  avatar: activeAvatar,
                  theme: activeTheme,
                  unlockedAvatars,
                  unlockedThemes
                }
              );
              setActiveSession(updated);
            } catch (err) {
              console.error('Failed to sync onStatsChange drawer event', err);
            }
          }
        }}
        unlockedIds={unlockedAchievements}
        onUnlockToast={handleUnlockToast}
        activeSession={activeSession}
        onSessionChange={handleSessionChange}
        activeAvatar={activeAvatar}
        onEquipAvatar={handleEquipAvatar}
        activeTheme={activeTheme}
        onEquipTheme={handleEquipTheme}
        unlockedAvatars={unlockedAvatars}
        onUnlockAvatar={handleUnlockAvatar}
        unlockedThemes={unlockedThemes}
        onUnlockTheme={handleUnlockTheme}
        onPlayCustomList={selectCustomCategory}
        onBuyStreakFreeze={handleBuyStreakFreeze}
        onBuyAvatar={handleBuyAvatar}
        onBuyTheme={handleBuyTheme}
      />

      {/* 2. Educational Definition Fact post-match Popup */}
      {showEduPopup && (
        <EducationalPopup
          word={secretWord}
          category={category}
          isWon={gameStatus === 'won'}
          onClose={() => { playClickSound(); setShowEduPopup(false); }}
          onPlayAgain={() => {
            playClickSound();
            setShowEduPopup(false);
            if (activeView === 'playing-classic') {
              // Reload random category word
              selectClassicCategory(category);
            } else if (activeView === 'playing-time-attack') {
              startTimeAttack();
            } else if (activeView === 'playing-daily') {
              alert("📅 You solved the Daily Word! Come back tomorrow for the next shared word.");
              setActiveView('home');
            } else {
              setActiveView('home');
            }
          }}
        />
      )}

      {/* 3. Bottom Left Trophy Unlocked Sticker Toast */}
      {activeToast && (
        <div 
          id="toast-achievement" 
          className="fixed bottom-4 left-4 z-50 bg-[#121212] text-white border-3 border-yellow-400 rounded-2xl p-4 shadow-[4px_4px_0px_rgba(0,0,0,0.5)] flex items-start gap-3.5 max-w-sm animate-[slideIn_0.35s_cubic-bezier(0.175,0.885,0.32,1.275)] hover:scale-105 transition-transform"
        >
          <div className="p-2 bg-yellow-400 text-black rounded-lg shrink-0 border border-white animate-bounce">
            <Trophy className="w-6 h-6 fill-black" />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase text-yellow-300 tracking-widest flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Trophy Unlocked!
            </div>
            <h4 className="font-black text-sm tracking-wide mt-0.5">{activeToast.title}</h4>
            <p className="text-xs text-gray-300 font-medium leading-snug mt-0.5">{activeToast.description}</p>
            <div className="mt-1 text-[10px] font-black text-yellow-400">
              +{activeToast.rarity === 'legendary' ? '40 Coins & 100 XP' : activeToast.rarity === 'epic' ? '20 Coins & 50 XP' : '10 Coins & 30 XP'}
            </div>
          </div>
        </div>
      )}

      {/* Footer Navigation */}
      <footer className="w-full max-w-6xl mx-auto px-4 mt-12 pt-6 border-t-2 border-[#121212]/10 text-center relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold text-gray-500 pb-4 select-none">
        <div className="text-center sm:text-left">
          © {new Date().getFullYear()} Hangy Arcade. All rights reserved.
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 uppercase tracking-wider font-black">
          <Link to="/about" className="hover:text-black transition-colors">About Us</Link>
          <Link to="/privacy" className="hover:text-black transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-black transition-colors">Terms of Service</Link>
          <Link to="/contact" className="hover:text-black transition-colors">Contact Us</Link>
        </div>
      </footer>

      {location.pathname === '/' && (
        <div className="w-full flex flex-col items-center justify-center mt-10 pb-8 gap-2 relative z-20 select-none">
          <span className="text-2xl sm:text-3xl font-black text-[#121212] tracking-wider uppercase leading-none">
            Developed and Distributed By
          </span>
          <span className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider skew-x-[-8deg] px-4 py-1.5 bg-[#ff3a3a] border-2 border-[#121212] shadow-[3px_3px_0px_#121212] inline-block relative overflow-hidden">
            Sushipr Shakya
          </span>
          <a
            href="https://linkedin.com/in/sushipr-shakya-1bb803299"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => playClickSound()}
            className="mt-3 px-4 py-2 bg-[#0A66C2] hover:bg-[#0077b5] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2.5px_2.5px_0px_#121212] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1.5px_1.5px_0px_#121212] active:translate-x-[2.5px] active:translate-y-[2.5px] active:shadow-none transition-all inline-flex items-center gap-2 select-none cursor-pointer"
          >
            <span className="w-5 h-5 bg-white text-[#0A66C2] font-black rounded-full flex items-center justify-center text-[12px] leading-none select-none lowercase font-sans">in</span>
            <span>Connect on LinkedIn</span>
          </a>
        </div>
      )}

    </div>
  );
}

export default function Home() {
  const [activeSession, setActiveSession] = useState<UserSession | null>(() => AuthService.getSession());

  useEffect(() => {
    // App Boot / Mount Hydration
    const activeUser = sessionStorage.getItem('hangy_active_session');
    if (activeUser) {
      try {
        const raw = localStorage.getItem(`hangy_user_${activeUser}`);
        const userProfile = raw ? JSON.parse(raw) : null;
        if (userProfile) {
          setActiveSession(userProfile);
        }
      } catch (e) {
        console.error("App boot hydration failed", e);
      }
    }
  }, []);

  return (
    <GameWrapper
      key={activeSession ? activeSession.id : 'guest'}
      activeSession={activeSession}
      setActiveSession={setActiveSession}
    />
  );
}
