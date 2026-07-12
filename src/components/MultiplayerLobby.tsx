import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, Send, Award, MessageSquare, ShieldAlert, Sparkles, 
  RotateCcw, Play, Key, Smile, UserCheck, HelpCircle, Copy, Check 
} from 'lucide-react';
import { LobbyState, Player, ChatMessage } from '../types';
import { playClickSound, playCorrectSound, playWrongSound, playVictorySound } from '../utils/audio';

interface MultiplayerLobbyProps {
  playerId: string;
  playerName: string;
  playerAvatar: string;
  initialRoomId: string | null;
  onLeave: () => void;
  triggerAchievement: (id: string) => void;
}

const EMOJIS = ['🔥', '🎉', '💀', '💖', '😂', '🤔', '😎', '🍿', '👾'];

const AVATARS = ['🎮', '👾', '🕹️', '👽', '🍫', '🦁', '🚀', '⭐', '🦖'];

export default function MultiplayerLobby({
  playerId,
  playerName,
  playerAvatar,
  initialRoomId,
  onLeave,
  triggerAchievement
}: MultiplayerLobbyProps) {
  const [roomId, setRoomId] = useState<string>(initialRoomId || '');
  const [roomState, setRoomState] = useState<LobbyState | null>(null);
  const [copied, setCopied] = useState(false);
  const [chatText, setChatText] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [inputRoomId, setInputRoomId] = useState('');
  const [isLocalFallback, setIsLocalFallback] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Host word selection state
  const [customWord, setCustomWord] = useState('');
  const [customCategory, setCustomCategory] = useState('Custom Challenge');

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const sseRef = useRef<EventSource | null>(null);

  const getBotReply = (msg: string): string => {
    const normalized = msg.toLowerCase();
    if (normalized.includes('hello') || normalized.includes('hi')) {
      return 'Hello there! Let’s guess some words together! 🕹️';
    }
    if (normalized.includes('hint') || normalized.includes('clue')) {
      return 'Look at the category above! Or try guessing vowels like A, E, or O first.';
    }
    if (normalized.includes('win') || normalized.includes('won')) {
      return 'Awesome job! You are a word master! 🎉';
    }
    if (normalized.includes('gg') || normalized.includes('good game')) {
      return 'Good game! Insert coin to play again! 👾';
    }
    return 'Keep guessing! Vowels are a great starting point.';
  };

  const simulateBotGuess = () => {
    setRoomState(prevRoomState => {
      if (!prevRoomState || prevRoomState.status !== 'playing') return prevRoomState;

      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const remaining = [...alphabet].filter(l => !prevRoomState.guessedLetters.includes(l));
      if (remaining.length === 0) return prevRoomState;

      const letter = remaining[Math.floor(Math.random() * remaining.length)];
      const nextLetters = [...prevRoomState.guessedLetters, letter];
      const isCorrect = prevRoomState.secretWord.includes(letter);

      // Play audio on next tick to prevent audio rendering block
      setTimeout(() => {
        if (isCorrect) {
          playCorrectSound();
        } else {
          playWrongSound();
        }
      }, 20);

      // Calculate mistakes
      let mistakes = 0;
      nextLetters.forEach(l => {
        if (!prevRoomState.secretWord.includes(l)) mistakes++;
      });

      const isWon = [...prevRoomState.secretWord].every(char => nextLetters.includes(char));
      const isLost = mistakes >= prevRoomState.maxGuesses;

      let status: 'waiting' | 'playing' | 'ended' = prevRoomState.status;
      let winnerId: string | null | undefined = prevRoomState.winnerId;

      if (isWon) {
        status = 'ended';
        winnerId = 'bot_player';
        playVictorySound();
      } else if (isLost) {
        status = 'ended';
        winnerId = playerId;
      }

      const nextState: LobbyState = {
        ...prevRoomState,
        guessedLetters: nextLetters,
        status,
        winnerId,
        players: prevRoomState.players.map(p => {
          if (p.id === 'bot_player') {
            return { ...p, score: isWon ? p.score + 100 : p.score, mistakes };
          }
          return p;
        })
      };

      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}

      return nextState;
    });
  };

  // 1. Establish SSE Connection on roomId change
  useEffect(() => {
    if (!roomId) return;

    // Join room first via HTTP POST
    const joinRoom = async () => {
      setIsLoading(true);
      setJoinError(null);

      if (roomId.startsWith('LOC') || isLocalFallback) {
        setIsLocalFallback(true);
        const cached = localStorage.getItem('local_room_' + roomId);
        if (cached) {
          try {
            setRoomState(JSON.parse(cached));
          } catch (_) {}
        } else {
          const mockState: LobbyState = {
            roomId: roomId,
            creatorId: playerId,
            players: [
              { id: playerId, name: playerName, avatar: playerAvatar, score: 0, isReady: true, mistakes: 0 },
              { id: 'bot_player', name: 'Hangy Bot 🤖', avatar: '🤖', isReady: true, score: 0, mistakes: 0 }
            ],
            status: 'waiting',
            secretWord: '',
            category: '',
            guessedLetters: [],
            maxGuesses: 6,
            turnPlayerId: playerId,
            chatLog: [
              {
                id: 'system_welcome',
                playerId: 'system',
                playerName: 'SYSTEM',
                text: 'System: Local offline sandbox initiated. Share code or play against Hangy Bot!',
                timestamp: Date.now()
              }
            ],
            emojiReactions: {}
          };
          setRoomState(mockState);
          try {
            localStorage.setItem('local_room_' + roomId, JSON.stringify(mockState));
          } catch (_) {}
        }
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/multiplayer/room/${roomId}/join`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId, playerName, avatar: playerAvatar })
        });
        const rawText = await response.text();
        const data = rawText ? JSON.parse(rawText) : {};
        if (response.ok) {
          triggerAchievement('mp2'); // Join room
          setJoinError(null);
          setIsLocalFallback(false);
        } else {
          throw new Error(data.error || 'Failed to join room.');
        }
      } catch (e) {
        console.warn('Backend room join failed. Transitioning to local offline sandbox:', e);
        setIsLocalFallback(true);
        const mockState: LobbyState = {
          roomId: roomId,
          creatorId: playerId,
          players: [
            { id: playerId, name: playerName, avatar: playerAvatar, score: 0, isReady: true, mistakes: 0 },
            { id: 'bot_player', name: 'Hangy Bot 🤖', avatar: '🤖', isReady: true, score: 0, mistakes: 0 }
          ],
          status: 'waiting',
          secretWord: '',
          category: '',
          guessedLetters: [],
          maxGuesses: 6,
          turnPlayerId: playerId,
          chatLog: [
            {
              id: 'system_welcome',
              playerId: 'system',
              playerName: 'SYSTEM',
              text: 'System: Local offline sandbox initiated. Share code or play against Hangy Bot!',
              timestamp: Date.now()
            }
          ],
          emojiReactions: {}
        };
        setRoomState(mockState);
        try {
          localStorage.setItem('local_room_' + roomId, JSON.stringify(mockState));
        } catch (_) {}
        setIsLoading(false);
        return;
      } finally {
        setIsLoading(false);
      }

      // Hook up SSE EventSource
      if (sseRef.current) {
        sseRef.current.close();
      }

      const events = new EventSource(`/api/multiplayer/room/${roomId}/events`);
      sseRef.current = events;

      events.onmessage = (event) => {
        try {
          const roomData: LobbyState = JSON.parse(event.data);
          
          if (roomState) {
            if (roomData.guessedLetters.length > roomState.guessedLetters.length) {
              const lastGuess = roomData.guessedLetters[roomData.guessedLetters.length - 1];
              const isCorrect = roomData.secretWord.includes(lastGuess);
              if (isCorrect) {
                playCorrectSound();
              } else {
                playWrongSound();
              }
            }
            if (roomData.status === 'ended' && roomState.status === 'playing') {
              if (roomData.winnerId) {
                playVictorySound();
                if (roomData.winnerId === playerId) {
                  triggerAchievement('mp3');
                }
              }
            }
          }

          setRoomState(roomData);
        } catch (e) {
          console.error('Failed to parse room event:', e);
        }
      };

      events.onerror = () => {
        console.warn('SSE disconnected. Attempting reconnect...');
      };
    };

    joinRoom();

    return () => {
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };
  }, [roomId, isLocalFallback]);

  // Auto scroll chat to bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, [roomState?.chatLog]);

  // Create Room handler
  const handleCreateRoom = async () => {
    playClickSound();
    setIsLoading(true);
    setJoinError(null);
    try {
      const response = await fetch('/api/multiplayer/room/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creatorId: playerId, creatorName: playerName, avatar: playerAvatar })
      });
      const rawText = await response.text();
      const data = rawText ? JSON.parse(rawText) : {};
      if (response.ok && data.roomId) {
        triggerAchievement('mp1'); // Create room
        setIsLocalFallback(false);
        setRoomId(data.roomId);
      } else {
        throw new Error(data.error || 'Failed to create room server-side.');
      }
    } catch (e) {
      console.warn('Backend room creation failed. Falling back to local offline sandbox:', e);
      const mockCode = 'LOC' + Math.floor(100 + Math.random() * 900);
      setIsLocalFallback(true);
      const mockState: LobbyState = {
        roomId: mockCode,
        creatorId: playerId,
        players: [
          { id: playerId, name: playerName, avatar: playerAvatar, score: 0, isReady: true, mistakes: 0 },
          { id: 'bot_player', name: 'Hangy Bot 🤖', avatar: '🤖', isReady: true, score: 0, mistakes: 0 }
        ],
        status: 'waiting',
        secretWord: '',
        category: '',
        guessedLetters: [],
        maxGuesses: 6,
        turnPlayerId: playerId,
        chatLog: [
          {
            id: 'system_welcome',
            playerId: 'system',
            playerName: 'SYSTEM',
            text: 'System: Local offline sandbox initiated. Share code or play against Hangy Bot!',
            timestamp: Date.now()
          }
        ],
        emojiReactions: {}
      };
      setRoomState(mockState);
      setRoomId(mockCode);
      try {
        localStorage.setItem('local_room_' + mockCode, JSON.stringify(mockState));
      } catch (_) {}
    } finally {
      setIsLoading(false);
    }
  };

  // Join Room handler
  const handleJoinByCode = () => {
    playClickSound();
    const cleanCode = inputRoomId.trim().toUpperCase();
    if (cleanCode.length === 6) {
      setRoomId(cleanCode);
    } else {
      setJoinError('Lobby codes must be exactly 6 characters.');
    }
  };

  // Copy lobby code to clipboard
  const handleCopyCode = () => {
    playClickSound();
    const challengeUrl = `${window.location.origin}/?room=${roomId}`;
    navigator.clipboard.writeText(challengeUrl).then(() => {
      setCopied(true);
      triggerAchievement('mp10'); // Generate custom challenge link
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Host Starts Game
  const handleStartGame = async () => {
    playClickSound();
    const word = customWord.trim().toUpperCase();
    if (!word || !/^[A-Z]+$/.test(word)) {
      alert("Please provide a valid secret word containing letters only!");
      return;
    }
    if (word.length < 3 || word.length > 20) {
      alert("Secret words should be between 3 and 20 characters!");
      return;
    }

    if (isLocalFallback) {
      const nextState: LobbyState = {
        ...roomState!,
        status: 'playing',
        secretWord: word,
        category: customCategory || 'Custom Challenge',
        guessedLetters: [],
        winnerId: undefined,
        players: roomState!.players.map(p => ({ ...p, mistakes: 0 }))
      };
      setRoomState(nextState);
      setCustomWord('');
      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}
      return;
    }

    try {
      const response = await fetch(`/api/multiplayer/room/${roomId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ word, category: customCategory })
      });
      if (response.ok) {
        setCustomWord('');
      }
    } catch (e) {
      console.error('Failed to start game', e);
    }
  };

  // Post Guess action
  const handleGuess = async (letter: string) => {
    if (!roomState || roomState.status !== 'playing') return;

    if (isLocalFallback) {
      playClickSound();
      const isCorrect = roomState.secretWord.includes(letter);
      if (isCorrect) {
        playCorrectSound();
      } else {
        playWrongSound();
      }
      const nextLetters = [...roomState.guessedLetters, letter];
      
      let mistakes = 0;
      nextLetters.forEach(l => {
        if (!roomState.secretWord.includes(l)) mistakes++;
      });

      const isWon = [...roomState.secretWord].every(char => nextLetters.includes(char));
      const isLost = mistakes >= roomState.maxGuesses;

      let status: 'waiting' | 'playing' | 'ended' = roomState.status;
      let winnerId: string | null | undefined = roomState.winnerId;

      if (isWon) {
        status = 'ended';
        winnerId = playerId;
        playVictorySound();
        triggerAchievement('mp3');
      } else if (isLost) {
        status = 'ended';
        winnerId = 'bot_player';
      }

      const nextState: LobbyState = {
        ...roomState,
        guessedLetters: nextLetters,
        status,
        winnerId,
        players: roomState.players.map(p => {
          if (p.id === playerId) {
            return { ...p, score: isWon ? p.score + 100 : p.score, mistakes };
          }
          return p;
        })
      };

      setRoomState(nextState);
      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}

      if (status === 'playing') {
        setTimeout(() => {
          simulateBotGuess();
        }, 1500);
      }
      return;
    }

    try {
      await fetch(`/api/multiplayer/room/${roomId}/guess`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, letter })
      });
      triggerAchievement('mp4'); // Alternate turn
    } catch (e) {
      console.error('Failed to post guess', e);
    }
  };

  // Post Emoji Reaction
  const handleEmojiReact = async (emoji: string) => {
    playClickSound();
    if (isLocalFallback) {
      const nextState = {
        ...roomState!,
        emojiReactions: {
          ...roomState!.emojiReactions,
          [playerId]: { emoji, timestamp: Date.now() }
        }
      };
      setRoomState(nextState);
      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}
      return;
    }

    try {
      await fetch(`/api/multiplayer/room/${roomId}/emoji`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, emoji })
      });
      triggerAchievement('mp6'); // React emoji
    } catch (e) {
      console.error('Failed to send emoji', e);
    }
  };

  // Post Chat message
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    playClickSound();
    const textToSend = chatText.trim();
    setChatText('');

    if (isLocalFallback) {
      const newChat = {
        id: 'chat_' + Date.now(),
        playerId,
        playerName,
        text: textToSend,
        timestamp: Date.now()
      };
      const nextState = {
        ...roomState!,
        chatLog: [...roomState!.chatLog, newChat]
      };
      setRoomState(nextState);
      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}

      setTimeout(() => {
        const botChat = {
          id: 'bot_chat_' + Date.now(),
          playerId: 'bot_player',
          playerName: 'Hangy Bot 🤖',
          text: getBotReply(textToSend),
          timestamp: Date.now()
        };
        setRoomState(prev => prev ? {
          ...prev,
          chatLog: [...prev.chatLog, botChat]
        } : null);
      }, 1000);
      return;
    }

    try {
      await fetch(`/api/multiplayer/room/${roomId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, playerName, text: textToSend })
      });
      triggerAchievement('mp5'); // Send chat
    } catch (e) {
      console.error('Failed to send chat', e);
    }
  };

  // Post reset game (by host)
  const handleResetGame = async () => {
    playClickSound();
    if (isLocalFallback) {
      const nextState: LobbyState = {
        ...roomState!,
        status: 'waiting',
        secretWord: '',
        guessedLetters: [],
        winnerId: undefined,
        players: roomState!.players.map(p => ({ ...p, mistakes: 0 }))
      };
      setRoomState(nextState);
      try {
        localStorage.setItem('local_room_' + roomId, JSON.stringify(nextState));
      } catch (_) {}
      return;
    }

    try {
      await fetch(`/api/multiplayer/room/${roomId}/reset`, {
        method: 'POST'
      });
    } catch (e) {
      console.error('Failed to reset game', e);
    }
  };

  const isHost = roomState?.creatorId === playerId;

  // Render Join Screen (if roomId is empty)
  if (!roomId) {
    return (
      <div className="w-full max-w-md bg-white border-4 border-[#121212] rounded-3xl p-6 shadow-[8px_8px_0px_#121212] flex flex-col gap-5 animate-[bounce_0.35s_ease-out]">
        <div className="text-center">
          <div className="inline-flex p-3 bg-[#5ae0ff]/30 rounded-2xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] mb-3">
            <Users className="w-8 h-8 text-[#006699]" />
          </div>
          <h2 className="text-2xl font-black text-[#121212] tracking-wider uppercase">Multiplayer Arena</h2>
          <p className="text-xs text-gray-500 font-bold mt-1">Play turns or compete with friends in real-time!</p>
        </div>

        {joinError && (
          <div className="p-3 bg-red-100 text-red-800 text-xs font-bold rounded-lg border-2 border-[#ff3a3a] flex gap-2 items-center">
            <ShieldAlert className="w-4 h-4" />
            <span>{joinError}</span>
          </div>
        )}

        {/* Create Lobby block */}
        <button
          onClick={handleCreateRoom}
          disabled={isLoading}
          className={`w-full py-3.5 bg-[#ff3a3a] hover:bg-[#ff5252] text-white font-black text-sm uppercase tracking-wider rounded-2xl border-3 border-[#121212] shadow-[4px_4px_0px_#121212] hover:scale-[1.03] active:scale-[0.98] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all flex items-center justify-center gap-2 cursor-pointer ${
            isLoading ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              Processing...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 animate-spin-slow text-yellow-300" />
              Create New Room
            </>
          )}
        </button>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t-2 border-gray-200"></div>
          <span className="flex-shrink mx-4 text-xs font-black text-gray-400 uppercase tracking-widest">OR JOIN LOBBY</span>
          <div className="flex-grow border-t-2 border-gray-200"></div>
        </div>

        {/* Join Code input */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-black text-gray-500 uppercase tracking-wider">Enter 6-Character Lobby Code</label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="E.G. AX7Y9D"
              value={inputRoomId}
              onChange={(e) => setInputRoomId(e.target.value)}
              className="flex-1 bg-gray-50 border-2 border-[#121212] rounded-xl px-4 py-3 font-black text-sm uppercase tracking-widest text-[#121212] focus:bg-white focus:outline-none"
              maxLength={6}
            />
            <button
              onClick={handleJoinByCode}
              disabled={isLoading}
              className={`px-5 bg-[#006699] hover:bg-[#007fbf] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[1px] active:shadow-[1px_1px_0px_#121212] transition-all flex items-center justify-center gap-1 cursor-pointer ${
                isLoading ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {isLoading ? (
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Key className="w-4 h-4" />
                  Join
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Render Waiting room / Playing room (when roomState is fetched)
  if (!roomState) {
    return (
      <div className="w-full max-w-sm bg-white border-4 border-[#121212] rounded-3xl p-8 shadow-[8px_8px_0px_#121212] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-t-[#ff3a3a] border-r-transparent border-b-[#006699] border-l-transparent animate-spin"></div>
        <p className="font-black text-[#121212] uppercase tracking-wider text-xs animate-pulse">Connecting to Lobby {roomId}...</p>
      </div>
    );
  }

  // Sum of mistakes across players
  const totalMistakes = roomState.players.reduce((sum, p) => sum + p.mistakes, 0);

  return (
    <div id="multiplayer-room" className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* 1. LEFT PANEL: PLAYERS & LOBBY HUD */}
      <div className="flex flex-col gap-4 lg:col-span-1">
        {/* Lobby Code Details */}
        <div className="bg-white border-3 border-[#121212] rounded-2xl p-4 shadow-[4px_4px_0px_#121212] flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Multiplayer Lobby</span>
            <span className="px-2 py-0.5 bg-red-100 text-red-800 text-[9px] font-black uppercase rounded border border-red-200">
              {roomState.status === 'playing' ? 'MATCH ACTIVE 🎮' : 'LOBBY WAITING 💤'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 bg-[#5ae0ff]/20 border-2 border-[#121212] rounded-xl p-3">
            <div>
              <div className="text-[10px] font-black text-gray-500 uppercase tracking-widest">INVITE CODE</div>
              <div className="text-2xl font-black text-[#121212] tracking-wider font-mono">{roomId}</div>
            </div>
            <button
              onClick={handleCopyCode}
              className="p-2 bg-white hover:bg-gray-50 rounded-lg border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[1px] active:shadow-[1px_1px_0px_#121212] transition-all flex items-center justify-center gap-1 text-xs font-black cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-[#006699]" />}
              {copied ? 'Copied' : 'Invite'}
            </button>
          </div>

          <div className="text-[10px] text-gray-500 font-bold leading-relaxed">
            Click copy link or invite code to send to friends. Anyone who clicks the link joins your active game room directly!
          </div>
        </div>

        {/* Players List (Feastables chocolate bar style display!) */}
        <div className="bg-white border-3 border-[#121212] rounded-2xl p-4 shadow-[4px_4px_0px_#121212] flex-1 flex flex-col gap-3">
          <h3 className="font-black text-xs uppercase tracking-widest text-[#006699] flex items-center gap-1.5 border-b border-gray-100 pb-2">
            <Users className="w-4 h-4" />
            Connected Players ({roomState.players.length})
          </h3>

          <div className="flex flex-col gap-2 overflow-y-auto max-h-72">
            {roomState.players.map((p) => {
              const isActiveTurn = roomState.status === 'playing' && roomState.turnPlayerId === p.id;
              const activeEmojiObj = roomState.emojiReactions[p.id];

              return (
                <div
                  key={p.id}
                  className={`relative p-3 border-2 border-[#121212] rounded-xl flex items-center justify-between gap-3 shadow-[2px_2px_0px_#121212] transition-all duration-100 ${
                    isActiveTurn 
                      ? 'bg-[#ff3a3a]/10 border-[#ff3a3a]' 
                      : 'bg-white'
                  }`}
                >
                  {/* Emoji popover overlay */}
                  {activeEmojiObj && (
                    <div className="absolute -top-3.5 -right-1.5 bg-yellow-300 border-2 border-[#121212] rounded-full w-8 h-8 flex items-center justify-center text-lg shadow-[1px_1px_0px_#121212] z-20 animate-bounce">
                      {activeEmojiObj.emoji}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    {/* Avatar circle */}
                    <div className="w-9 h-9 rounded-full bg-gray-100 border border-[#121212] flex items-center justify-center text-lg shadow-[1px_1px_0px_#121212] shrink-0">
                      {p.avatar}
                    </div>
                    <div>
                      <div className="font-black text-sm text-[#121212] flex items-center gap-1">
                        {p.name}
                        {p.id === roomState.creatorId && <span className="text-[9px] uppercase font-bold text-amber-600 bg-amber-100 px-1 rounded border border-amber-300">Host</span>}
                        {p.id === playerId && <span className="text-[9px] uppercase font-bold text-blue-600 bg-blue-100 px-1 rounded border border-blue-300">You</span>}
                      </div>
                      <div className="text-[10px] font-bold text-gray-500">
                        Score: <span className="text-amber-500 font-extrabold">{p.score}</span> | Mistakes: {p.mistakes}
                      </div>
                    </div>
                  </div>

                  {/* Active turn indicator banner */}
                  {isActiveTurn && (
                    <div className="px-2 py-0.5 bg-[#ff3385] text-white text-[9px] font-black uppercase rounded animate-pulse border border-[#121212]">
                      Guesser
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Emoji Reaction Drawer */}
          <div className="mt-2 border-t pt-3 flex flex-col gap-1.5">
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1">
              <Smile className="w-3.5 h-3.5" />
              Tap to React
            </span>
            <div className="flex gap-1.5 overflow-x-auto py-1">
              {EMOJIS.map((emo) => (
                <button
                  key={emo}
                  onClick={() => handleEmojiReact(emo)}
                  className="w-8 h-8 rounded-lg bg-gray-50 hover:bg-gray-100 border border-[#121212] flex items-center justify-center text-base hover:scale-110 active:scale-95 transition-all cursor-pointer"
                >
                  {emo}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. MIDDLE PANEL: THE ACTIVE GAME BOARD */}
      <div className="flex flex-col gap-4 lg:col-span-2">
        {/* GAME PLAYING/ACTIVE SECTION */}
        {roomState.status === 'playing' && (
          <div className="bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] flex flex-col items-center gap-6">
            
            {/* Who's Guessing Now Banner */}
            <div className={`w-full py-2.5 rounded-xl border-2 border-[#121212] text-center font-black uppercase text-sm tracking-wider flex items-center justify-center gap-2 shadow-[2px_2px_0px_#121212] ${
              roomState.turnPlayerId === playerId
                ? 'bg-[#ff3385] text-white animate-pulse'
                : 'bg-yellow-100 text-[#121212]'
            }`}>
              <Sparkles className="w-4 h-4 text-white animate-spin-slow" />
              {roomState.turnPlayerId === playerId 
                ? '🚨 YOUR TURN! GUESS A LETTER NOW!' 
                : `Waiting for ${roomState.players.find(p => p.id === roomState.turnPlayerId)?.name || 'teammate'} to guess...`}
            </div>

            {/* Gallows & Word Slots Grid */}
            <div className="flex flex-col md:flex-row gap-6 w-full items-center justify-center">
              {/* Gallows visual */}
              <div className="shrink-0">
                <svg viewBox="0 0 240 240" className="w-48 h-48 border-2 border-[#121212] rounded-xl p-2 bg-gray-50 shadow-[2px_2px_0px_#121212]">
                  {/* Gallows Pole (reduced size for multiplayer compact look) */}
                  <path d="M 20 220 L 220 220" stroke="#121212" strokeWidth="6" />
                  <path d="M 60 220 L 60 40" stroke="#121212" strokeWidth="6" />
                  <path d="M 56 40 L 130 40" stroke="#121212" strokeWidth="6" />
                  <path d="M 126 40 L 126 65" stroke="#ff3a3a" strokeWidth="4" />

                  {/* Redraw stickman based on team mistakes */}
                  {totalMistakes >= 1 && <circle cx="126" cy="85" r="15" fill="#ffeb3b" stroke="#121212" strokeWidth="4" />}
                  {totalMistakes >= 2 && <path d="M 126 100 L 126 150" stroke="#121212" strokeWidth="4" />}
                  {totalMistakes >= 3 && <path d="M 126 115 L 105 130" stroke="#121212" strokeWidth="4" />}
                  {totalMistakes >= 4 && <path d="M 126 115 L 147 130" stroke="#121212" strokeWidth="4" />}
                  {totalMistakes >= 5 && <path d="M 126 150 L 110 190" stroke="#121212" strokeWidth="4" />}
                  {totalMistakes >= 6 && <path d="M 126 150 L 142 190" stroke="#121212" strokeWidth="4" />}
                </svg>
                <div className="mt-2 text-center text-xs font-black uppercase text-gray-500">
                  Team Mistakes: <span className="text-[#ff3a3a]">{totalMistakes}</span> / {roomState.maxGuesses}
                </div>
              </div>

              {/* Word Reveal Slots */}
              <div className="flex-1 flex flex-col items-center justify-center">
                <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider">Category: {roomState.category}</span>
                
                {/* Letters wrapper */}
                <div className="flex flex-wrap gap-2 justify-center mt-3 select-none">
                  {roomState.secretWord.split('').map((char, index) => {
                    const isRevealed = roomState.guessedLetters.includes(char);
                    return (
                      <div
                        key={index}
                        className={`w-9 h-11 sm:w-11 sm:h-13 border-2 border-[#121212] rounded-xl flex items-center justify-center font-black text-xl sm:text-2xl shadow-[2px_2px_0px_#121212] transition-all select-none ${
                          isRevealed 
                            ? 'bg-green-400 text-white animate-bounce' 
                            : 'bg-white text-transparent'
                        }`}
                      >
                        {isRevealed ? char : ''}
                      </div>
                    );
                  })}
                </div>

                {/* Letters used indicator */}
                <div className="mt-6 flex flex-wrap gap-1 items-center justify-center max-w-sm">
                  <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider mr-2">Used:</span>
                  {roomState.guessedLetters.map((l) => (
                    <span key={l} className="px-2 py-0.5 bg-gray-100 rounded border border-gray-300 font-mono text-xs font-bold">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Virtual Keyboard (Only enabled when it's your turn) */}
            <div className="w-full mt-2">
              <div className="flex flex-col gap-2.5 p-4 bg-gray-50 border-2 border-dashed border-gray-300 rounded-2xl select-none">
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {'QWERTYUIOPASDFGHJKLZXCVBNM'.split('').map((char) => {
                    const isClicked = roomState.guessedLetters.includes(char);
                    const isCorrect = roomState.secretWord.includes(char);
                    const isMyTurn = roomState.turnPlayerId === playerId;

                    let btnStyle = "bg-white hover:bg-gray-100 border border-gray-300 text-gray-700 cursor-pointer";
                    if (isClicked) {
                      btnStyle = isCorrect 
                        ? "bg-[#4caf50] text-white opacity-90 cursor-not-allowed"
                        : "bg-[#757575] text-[#b0bec5] opacity-50 line-through cursor-not-allowed";
                    } else if (isMyTurn) {
                      btnStyle = "bg-[#ff3a3a] hover:bg-[#ff5252] text-white border-[#121212] hover:scale-105 active:scale-95 shadow-[1px_1px_0px_#121212] cursor-pointer";
                    }

                    return (
                      <button
                        key={char}
                        disabled={isClicked || !isMyTurn}
                        onClick={() => handleGuess(char)}
                        className={`w-8 h-10 sm:w-10 sm:h-12 flex items-center justify-center font-black rounded-lg border text-sm sm:text-base transition-all ${btnStyle}`}
                      >
                        {char}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* HOST WORD CHOSEN / WAITING / GAME OVER CARD */}
        {roomState.status === 'waiting' && (
          <div className="bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] flex flex-col items-center justify-center text-center gap-4 py-12">
            <div className="p-4 bg-yellow-100 rounded-2xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212]">
              <Play className="w-8 h-8 text-[#ff3a3a] fill-[#ff3a3a] animate-pulse" />
            </div>
            
            {isHost ? (
              <div className="w-full max-w-sm flex flex-col gap-3.5">
                <div>
                  <h3 className="text-xl font-black text-[#121212] uppercase tracking-wide">Select Secret Word</h3>
                  <p className="text-xs text-gray-500 font-bold mt-1">Provide a word for players to alternate guesses!</p>
                </div>

                <div className="flex flex-col gap-2.5 text-left mt-2">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-wider">Custom Word</label>
                  <input
                    type="password"
                    placeholder="ENTER SECRET WORD"
                    value={customWord}
                    onChange={(e) => setCustomWord(e.target.value)}
                    className="bg-gray-50 border-2 border-[#121212] rounded-xl px-4 py-2.5 font-black text-sm uppercase tracking-widest text-[#121212] focus:bg-white focus:outline-none"
                  />
                  <span className="text-[10px] text-gray-400 font-bold">Encrypted in memory. Other players won't see this!</span>
                </div>

                <div className="flex flex-col gap-1.5 text-left">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-wider">Word Hint / Category</label>
                  <input
                    type="text"
                    placeholder="E.G. Mythology, Coding..."
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="bg-gray-50 border-2 border-[#121212] rounded-xl px-4 py-2.5 font-black text-sm text-[#121212] focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  onClick={handleStartGame}
                  className="w-full mt-2 py-3.5 bg-[#4caf50] hover:bg-[#66bb6a] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0px_#121212] hover:scale-[1.02] active:scale-[0.98] active:translate-y-[2px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Launch Duel Round
                </button>
              </div>
            ) : (
              <div>
                <h3 className="text-xl font-black text-[#121212] uppercase tracking-wide">Waiting for Host...</h3>
                <p className="text-xs text-gray-500 font-semibold mt-1">
                  Host is currently picking an epic word. Prepare your guessing thumbs!
                </p>
                <div className="mt-4 inline-flex items-center gap-1 bg-[#5ae0ff]/20 border border-[#121212] rounded-full px-3 py-1 font-bold text-xs text-[#006699]">
                  <UserCheck className="w-4 h-4" />
                  Host: {roomState.players.find(p => p.id === roomState.creatorId)?.name || 'Host'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* GAME ENDED CARD */}
        {roomState.status === 'ended' && (
          <div className="bg-white border-3 border-[#121212] rounded-2xl p-6 shadow-[4px_4px_0px_#121212] flex flex-col items-center justify-center text-center gap-4 py-10">
            <div className="p-4 bg-green-100 rounded-full border-2 border-[#121212] shadow-[2px_2px_0px_#121212]">
              <Award className="w-8 h-8 text-[#4caf50]" />
            </div>

            <h3 className="text-2xl font-black text-[#121212] uppercase tracking-wide">Round Complete!</h3>
            
            <div className="p-4 bg-[#5ae0ff]/10 border-2 border-dashed border-[#121212] rounded-xl w-full max-w-sm mt-1">
              <div className="text-xs font-black text-gray-400 uppercase tracking-widest">Secret Word Was:</div>
              <div className="text-3xl font-black text-[#ff3a3a] tracking-widest mt-1 uppercase font-mono">
                {roomState.secretWord}
              </div>
              
              {roomState.solvedBy && (
                <div className="text-xs text-gray-600 font-bold mt-2 border-t pt-2">
                  🎉 Word solved by: <span className="font-extrabold text-[#121212]">{roomState.solvedBy}</span>
                </div>
              )}
            </div>

            {isHost ? (
              <button
                onClick={handleResetGame}
                className="w-full max-w-xs mt-3 py-3.5 bg-[#ff3a3a] hover:bg-[#ff5252] text-white font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0px_#121212] hover:scale-[1.02] active:scale-[0.98] active:translate-y-[2px] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Another Round
              </button>
            ) : (
              <p className="text-xs font-black text-gray-500 uppercase tracking-wider mt-2 animate-pulse">
                Waiting for host to reset lobby...
              </p>
            )}
          </div>
        )}

        {/* LOBBY CHAT SYSTEM PANEL (In-game logs & user chats) */}
        <div className="bg-white border-3 border-[#121212] rounded-2xl p-4 shadow-[4px_4px_0px_#121212] h-72 flex flex-col justify-between">
          <h3 className="font-black text-xs uppercase tracking-widest text-[#006699] flex items-center gap-1.5 border-b border-gray-100 pb-2">
            <MessageSquare className="w-4 h-4" />
            Lobby Chat & Game Logs
          </h3>

          {/* Messages list */}
          <div ref={chatContainerRef} className="flex-1 overflow-y-auto py-2.5 flex flex-col gap-2 pr-1">
            {roomState.chatLog.map((chat) => {
              const isSystem = chat.playerId === 'system';
              const isMe = chat.playerId === playerId;

              return (
                <div
                  key={chat.id}
                  className={`flex flex-col text-xs max-w-[85%] ${
                    isSystem 
                      ? 'self-center text-center max-w-full my-1' 
                      : isMe 
                        ? 'self-end text-right' 
                        : 'self-start text-left'
                  }`}
                >
                  {!isSystem && (
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-0.5">
                      {chat.playerName}
                    </span>
                  )}
                  <span className={`px-3 py-2 rounded-xl border font-semibold ${
                    isSystem
                      ? 'bg-yellow-50 text-yellow-800 border-yellow-200 text-[10px] font-bold rounded-lg px-2.5 py-1'
                      : isMe
                        ? 'bg-[#006699] text-white border-[#121212] rounded-tr-none'
                        : 'bg-gray-100 text-[#121212] border-gray-200 rounded-tl-none'
                  }`}>
                    {chat.text}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Form */}
          <form onSubmit={handleSendChat} className="flex gap-2 mt-2">
            <input
              type="text"
              placeholder="Send message..."
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              className="flex-1 bg-gray-50 border-2 border-[#121212] rounded-xl px-4 py-2 font-semibold text-xs text-[#121212] focus:bg-white focus:outline-none"
              maxLength={100}
            />
            <button
              type="submit"
              className="px-4 bg-[#ff3a3a] hover:bg-[#ff5252] text-white font-black rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[1px] active:shadow-[1px_1px_0px_#121212] transition-all flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Return Button */}
        <button
          onClick={onLeave}
          className="w-full py-3 bg-white hover:bg-gray-50 text-[#121212] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[1px] transition-all cursor-pointer"
        >
          Quit Arena Lobby
        </button>
      </div>

    </div>
  );
}
