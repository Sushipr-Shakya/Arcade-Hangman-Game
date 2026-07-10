export interface WordItem {
  word: string;
  category: string;
  hint: string;
}

export interface UserStats {
  ownerId?: string;
  coins: number;
  currentStreak: number;
  highestStreak: number;
  lastPlayedDate: string | null;
  streakFreezes: number;
  xp: number;
  totalSolved: number;
  totalPlayed: number;
  totalPlayTime: number; // Cumulative playtime in seconds
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'milestones' | 'streaks' | 'speedrun' | 'vocabulary' | 'multiplayer' | 'secrets';
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  isReady: boolean;
  mistakes: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
}

export interface LobbyState {
  roomId: string;
  creatorId: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'ended';
  secretWord: string;
  category: string;
  guessedLetters: string[];
  maxGuesses: number;
  turnPlayerId: string; // for pass-and-play or cooperative / turn-based
  winnerId?: string;
  chatLog: ChatMessage[];
  emojiReactions: { [playerId: string]: { emoji: string; timestamp: number } };
  startedAt?: number;
  solvedBy?: string;
}

export type GameMode = 'classic' | 'daily' | 'time-attack' | 'multiplayer';
