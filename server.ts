import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { DB, hashPassword } from './server-db';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialized Gemini Client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('GEMINI_API_KEY is missing. Please add it to your secrets panel.');
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiInstance;
}

// Global In-Memory Multiplayer Store
interface Player {
  id: string;
  name: string;
  avatar: string;
  score: number;
  isReady: boolean;
  mistakes: number;
}

interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
}

interface LobbyState {
  roomId: string;
  creatorId: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'ended';
  secretWord: string;
  category: string;
  guessedLetters: string[];
  maxGuesses: number;
  turnPlayerId: string;
  winnerId?: string;
  chatLog: ChatMessage[];
  emojiReactions: { [playerId: string]: { emoji: string; timestamp: number } };
  startedAt?: number;
  solvedBy?: string;
}

const rooms: { [roomId: string]: LobbyState } = {};
const sseClients: { [roomId: string]: any[] } = {};

// Helper to broadcast room changes
function broadcastRoomState(roomId: string) {
  const room = rooms[roomId];
  if (!room) return;
  const clients = sseClients[roomId] || [];
  clients.forEach((res) => {
    try {
      res.write(`data: ${JSON.stringify(room)}\n\n`);
    } catch (e) {
      // client disconnected
    }
  });
}

// Clean up old rooms hourly to prevent memory leaks
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach((id) => {
    const room = rooms[id];
    if (room.startedAt && now - room.startedAt > 12 * 60 * 60 * 1000) {
      delete rooms[id];
      delete sseClients[id];
    }
  });
}, 60 * 60 * 1000);

// ----------------- USER AUTHENTICATION & SYNC ENDPOINTS -----------------

// API: Register User
app.post('/api/auth/register', async (req, res) => {
  const { username, password, guestStats, guestAchievements } = req.body;
  if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const cleanUsername = username.trim();
  if (cleanUsername.length < 3 || cleanUsername.length > 12) {
    return res.status(400).json({ error: 'Username must be between 3 and 12 characters' });
  }

  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters long' });
  }

  const existing = DB.findUser(cleanUsername);
  if (existing) {
    return res.status(400).json({ error: 'Username already taken' });
  }

  const passwordHash = hashPassword(password);
  const user = await DB.createUser(cleanUsername, passwordHash, guestStats);
  
  if (guestAchievements && Array.isArray(guestAchievements)) {
    await DB.syncUserData(cleanUsername, user.stats, guestAchievements, {});
  }

  const freshUser = DB.findUser(cleanUsername);
  if (freshUser) {
    const { passwordHash: _, ...userSafe } = freshUser;
    return res.json({ success: true, user: userSafe });
  }
  res.status(500).json({ error: 'Failed to retrieve registered user' });
});

// API: Login User
app.post('/api/auth/login', async (req, res) => {
  const { username, password, guestStats, guestAchievements } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  const user = DB.findUser(username);
  if (!user) {
    return res.status(400).json({ error: 'Invalid username or password' });
  }

  const calculatedHash = hashPassword(password);
  if (user.passwordHash !== calculatedHash) {
    return res.status(400).json({ error: 'Invalid username or password' });
  }

  // Merge guestStats and guestAchievements if provided!
  if (guestStats || (guestAchievements && Array.isArray(guestAchievements))) {
    await DB.mergeGuestData(username, guestStats, guestAchievements || []);
  }

  const freshUser = DB.findUser(username);
  if (freshUser) {
    const { passwordHash: _, ...userSafe } = freshUser;
    return res.json({ success: true, user: userSafe });
  }
  res.status(500).json({ error: 'Failed to retrieve logged in user' });
});

// API: Sync Progress (Stats, Achievements, Profile)
app.post('/api/auth/sync', async (req, res) => {
  const { username, stats, unlockedAchievements, profile } = req.body;
  if (!username) {
    return res.status(400).json({ error: 'Username is required to sync progress' });
  }

  const user = DB.findUser(username);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const updatedUser = await DB.syncUserData(username, stats, unlockedAchievements, profile);
  if (updatedUser) {
    const { passwordHash: _, ...userSafe } = updatedUser;
    return res.json({ success: true, user: userSafe });
  }
  res.status(500).json({ error: 'Failed to sync user stats' });
});

// API: Save Custom Word List
app.post('/api/wordlists/save', async (req, res) => {
  const { username, id, name, description, words } = req.body;
  if (!username || !name || !Array.isArray(words)) {
    return res.status(400).json({ error: 'Username, name, and words are required' });
  }

  const user = DB.findUser(username);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const savedList = await DB.saveWordList(username, { id, name, description, words });
  if (savedList) {
    return res.json({ success: true, list: savedList });
  }
  res.status(500).json({ error: 'Failed to save custom word list' });
});

// API: Delete Custom Word List
app.post('/api/wordlists/delete', async (req, res) => {
  const { username, listId } = req.body;
  if (!username || !listId) {
    return res.status(400).json({ error: 'Username and listId are required' });
  }

  const user = DB.findUser(username);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const success = await DB.deleteWordList(username, listId);
  if (success) {
    return res.json({ success: true });
  }
  res.status(400).json({ error: 'Failed to delete custom word list or list not found' });
});

// API: AI Word Explanation (Gemini)
app.post('/api/gemini/explain', async (req, res) => {
  const { word, category } = req.body;
  if (!word || typeof word !== 'string') {
    return res.status(400).json({ error: 'Valid word is required' });
  }

  try {
    const ai = getGeminiClient();
    const prompt = `Provide the dictionary definition and a fascinating, fun, or educational trivia fact for the word "${word}" (which is in the category "${category || 'General'}"). Provide the results strictly in the requested JSON structure.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'You are an educational dictionary and trivia guide. Keep explanations concise, clear, and engaging for all ages.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            definition: {
              type: Type.STRING,
              description: 'The clear dictionary definition of the word.',
            },
            trivia: {
              type: Type.STRING,
              description: 'An engaging, fun, or surprising trivia fact related to this word.',
            },
          },
          required: ['definition', 'trivia'],
        },
      },
    });

    const resultText = response.text || '{}';
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.error('Gemini explanation failed:', error);
    res.status(500).json({ 
      error: error.message || 'Failed to explain word using Gemini.',
      definition: 'A secret mystery word waiting to be uncovered!',
      trivia: 'No trivia available right now, but you got this!'
    });
  }
});

// API: Create Multiplayer Lobby
app.post('/api/multiplayer/room/create', (req, res) => {
  const { creatorId, creatorName, avatar } = req.body;
  if (!creatorId || !creatorName) {
    return res.status(400).json({ error: 'Creator parameters are required' });
  }

  // Generate a random 6-character room code
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No confusing Os, 0s, 1s, or Is
  let roomId = '';
  for (let i = 0; i < 6; i++) {
    roomId += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  // Create initial lobby state
  const newRoom: LobbyState = {
    roomId,
    creatorId,
    players: [
      {
        id: creatorId,
        name: creatorName,
        avatar: avatar || '🎮',
        score: 0,
        isReady: true,
        mistakes: 0,
      }
    ],
    status: 'waiting',
    secretWord: '',
    category: '',
    guessedLetters: [],
    maxGuesses: 6,
    turnPlayerId: creatorId,
    chatLog: [
      {
        id: 'welcome',
        playerId: 'system',
        playerName: 'Arcade Bot',
        text: `Welcome to Room ${roomId}! Share the code to invite friends!`,
        timestamp: Date.now(),
      }
    ],
    emojiReactions: {},
    startedAt: Date.now(),
  };

  rooms[roomId] = newRoom;
  sseClients[roomId] = [];

  res.json({ roomId });
});

// API: Establish SSE Stream for room updates
app.get('/api/multiplayer/room/:roomId/events', (req, res) => {
  const { roomId } = req.params;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  // SSE headers
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
  });

  // Add client
  if (!sseClients[roomId]) {
    sseClients[roomId] = [];
  }
  sseClients[roomId].push(res);

  // Send initial room state
  res.write(`data: ${JSON.stringify(room)}\n\n`);

  // Remove client on close
  req.on('close', () => {
    sseClients[roomId] = sseClients[roomId].filter((c) => c !== res);
  });
});

// API: Join Room
app.post('/api/multiplayer/room/:roomId/join', (req, res) => {
  const { roomId } = req.params;
  const { playerId, playerName, avatar } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  // Check if player already in room
  const existingPlayer = room.players.find((p) => p.id === playerId);
  if (!existingPlayer) {
    if (room.players.length >= 8) {
      return res.status(400).json({ error: 'Room is full (max 8 players)' });
    }
    room.players.push({
      id: playerId,
      name: playerName,
      avatar: avatar || '👾',
      score: 0,
      isReady: false,
      mistakes: 0,
    });
    room.chatLog.push({
      id: `join_${playerId}_${Date.now()}`,
      playerId: 'system',
      playerName: 'Arcade Bot',
      text: `${playerName} joined the lobby!`,
      timestamp: Date.now(),
    });
  } else {
    // Just update name/avatar if joined again
    existingPlayer.name = playerName;
    existingPlayer.avatar = avatar;
  }

  broadcastRoomState(roomId);
  res.json({ success: true, room });
});

// API: Start Game (by host)
app.post('/api/multiplayer/room/:roomId/start', (req, res) => {
  const { roomId } = req.params;
  const { word, category } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  if (!word || typeof word !== 'string') {
    return res.status(400).json({ error: 'A valid secret word is required' });
  }

  room.status = 'playing';
  room.secretWord = word.toUpperCase();
  room.category = category || 'Custom Challenge';
  room.guessedLetters = [];
  room.winnerId = undefined;
  room.solvedBy = undefined;
  room.players.forEach((p) => {
    p.mistakes = 0;
  });

  // First player gets turn
  if (room.players.length > 0) {
    room.turnPlayerId = room.players[0].id;
  }

  room.chatLog.push({
    id: `start_${Date.now()}`,
    playerId: 'system',
    playerName: 'Arcade Bot',
    text: `The game has started! Category: ${room.category}`,
    timestamp: Date.now(),
  });

  broadcastRoomState(roomId);
  res.json({ success: true });
});

// API: Guess Letter
app.post('/api/multiplayer/room/:roomId/guess', (req, res) => {
  const { roomId } = req.params;
  const { playerId, letter } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  if (room.status !== 'playing') {
    return res.status(400).json({ error: 'Game is not currently active' });
  }

  const char = letter.toUpperCase();
  if (room.guessedLetters.includes(char)) {
    return res.status(400).json({ error: 'Letter already guessed' });
  }

  room.guessedLetters.push(char);

  const isCorrect = room.secretWord.includes(char);
  const activePlayer = room.players.find((p) => p.id === playerId);

  if (!isCorrect) {
    if (activePlayer) {
      activePlayer.mistakes += 1;
    }
  } else {
    if (activePlayer) {
      activePlayer.score += 10; // score boost
    }
  }

  // Check Game Over (Loss)
  // Sum of mistakes across players
  const totalMistakes = room.players.reduce((sum, p) => sum + p.mistakes, 0);
  const isLost = totalMistakes >= room.maxGuesses;

  // Check Game Won
  const isWon = room.secretWord.split('').every((l) => room.guessedLetters.includes(l));

  if (isWon) {
    room.status = 'ended';
    room.winnerId = playerId;
    room.solvedBy = activePlayer ? activePlayer.name : 'Unknown';
    if (activePlayer) {
      activePlayer.score += 50; // victory bonus
    }
    room.chatLog.push({
      id: `won_${Date.now()}`,
      playerId: 'system',
      playerName: 'Arcade Bot',
      text: `🎉 VICTORY! ${room.solvedBy} solved the word: "${room.secretWord}"!`,
      timestamp: Date.now(),
    });
  } else if (isLost) {
    room.status = 'ended';
    room.chatLog.push({
      id: `lost_${Date.now()}`,
      playerId: 'system',
      playerName: 'Arcade Bot',
      text: `💀 GAME OVER! The word was: "${room.secretWord}". Better luck next time!`,
      timestamp: Date.now(),
    });
  } else {
    // If multiplayer, rotate turns on guess (even correct/incorrect guess, or only on incorrect guess?
    // Let's alternate turns on every valid guess to keep all players engaged!)
    const activeIdx = room.players.findIndex((p) => p.id === playerId);
    if (activeIdx !== -1) {
      const nextIdx = (activeIdx + 1) % room.players.length;
      room.turnPlayerId = room.players[nextIdx].id;
    }
  }

  broadcastRoomState(roomId);
  res.json({ success: true, isCorrect });
});

// API: Send Emoji Reaction
app.post('/api/multiplayer/room/:roomId/emoji', (req, res) => {
  const { roomId } = req.params;
  const { playerId, emoji } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  room.emojiReactions[playerId] = {
    emoji,
    timestamp: Date.now(),
  };

  broadcastRoomState(roomId);

  // Clear emoji after 3 seconds
  setTimeout(() => {
    if (rooms[roomId] && rooms[roomId].emojiReactions[playerId]?.emoji === emoji) {
      delete rooms[roomId].emojiReactions[playerId];
      broadcastRoomState(roomId);
    }
  }, 3000);

  res.json({ success: true });
});

// API: Send Chat Message
app.post('/api/multiplayer/room/:roomId/chat', (req, res) => {
  const { roomId } = req.params;
  const { playerId, playerName, text } = req.body;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  room.chatLog.push({
    id: `chat_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
    playerId,
    playerName,
    text,
    timestamp: Date.now(),
  });

  // Keep logs at a reasonable size (last 50 messages)
  if (room.chatLog.length > 50) {
    room.chatLog.shift();
  }

  broadcastRoomState(roomId);
  res.json({ success: true });
});

// API: Reset Room for next game
app.post('/api/multiplayer/room/:roomId/reset', (req, res) => {
  const { roomId } = req.params;
  const room = rooms[roomId];

  if (!room) {
    return res.status(404).json({ error: 'Room not found' });
  }

  room.status = 'waiting';
  room.secretWord = '';
  room.category = '';
  room.guessedLetters = [];
  room.winnerId = undefined;
  room.solvedBy = undefined;
  room.players.forEach((p) => {
    p.mistakes = 0;
  });

  room.chatLog.push({
    id: `reset_${Date.now()}`,
    playerId: 'system',
    playerName: 'Arcade Bot',
    text: `Ready for a new round! Host, choose a word!`,
    timestamp: Date.now(),
  });

  broadcastRoomState(roomId);
  res.json({ success: true });
});


// Serve Vite or Static files depending on Environment
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arcade Hangman Server running on http://localhost:${PORT}`);
  });
}

startServer();
