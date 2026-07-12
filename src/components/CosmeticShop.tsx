import React from 'react';
import { Sparkles, Flame, Check, Coins, ShoppingBag, Palette, Eye } from 'lucide-react';
import { UserStats } from '../types';
import { playClickSound, playSparkleSound } from '../utils/audio';

// Cosmetic Themes Configuration
export interface ThemeConfig {
  id: string;
  name: string;
  price: number;
  headerBg: string;
  bodyBg: string;
  cardBg: string;
  textPrimary: string;
  accentBg: string;
  accentText: string;
  borderClass: string;
  shadowClass: string;
}

export const THEMES: ThemeConfig[] = [
  {
    id: 'classic',
    name: 'Classic Arcade 🎮',
    price: 0,
    headerBg: 'bg-[#006699]',
    bodyBg: 'bg-[#5ae0ff]',
    cardBg: 'bg-white',
    textPrimary: 'text-[#121212]',
    accentBg: 'bg-[#ffeb3b]',
    accentText: 'text-[#121212]',
    borderClass: 'border-[#121212]',
    shadowClass: 'shadow-[3px_3px_0px_#121212]'
  },
  {
    id: 'terminal',
    name: 'Retro Terminal 📟',
    price: 150,
    headerBg: 'bg-[#0a140c] border-b-2 border-[#22c55e]',
    bodyBg: 'bg-[#050a06]',
    cardBg: 'bg-[#080f09] border-2 border-[#22c55e]',
    textPrimary: 'text-[#22c55e]',
    accentBg: 'bg-[#22c55e]',
    accentText: 'text-[#050a06]',
    borderClass: 'border-[#22c55e]',
    shadowClass: 'shadow-[3px_3px_0px_#22c55e]'
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon ⚡',
    price: 200,
    headerBg: 'bg-[#15001c] border-b-2 border-[#ff007f]',
    bodyBg: 'bg-[#08000c]',
    cardBg: 'bg-[#120017] border-2 border-[#00f6ff]',
    textPrimary: 'text-white',
    accentBg: 'bg-[#ff007f]',
    accentText: 'text-white',
    borderClass: 'border-[#00f6ff]',
    shadowClass: 'shadow-[3px_3px_0px_#ff007f]'
  },
  {
    id: 'sunset',
    name: 'Sunset Glow 🌇',
    price: 250,
    headerBg: 'bg-[#2a0e44] border-b-2 border-[#ff6b6b]',
    bodyBg: 'bg-[#150624]',
    cardBg: 'bg-[#220b38] border-2 border-[#ff6b6b]',
    textPrimary: 'text-[#fcd34d]',
    accentBg: 'bg-[#ff6b6b]',
    accentText: 'text-white',
    borderClass: 'border-[#ff6b6b]',
    shadowClass: 'shadow-[3px_3px_0px_#fcd34d]'
  },
  {
    id: 'forest',
    name: 'Forest Canopy 🌲',
    price: 150,
    headerBg: 'bg-[#152e18] border-b-2 border-[#417645]',
    bodyBg: 'bg-[#0a170c]',
    cardBg: 'bg-[#112414] border-2 border-[#a7c957]',
    textPrimary: 'text-[#f4f9f4]',
    accentBg: 'bg-[#a7c957]',
    accentText: 'text-[#152e18]',
    borderClass: 'border-[#a7c957]',
    shadowClass: 'shadow-[3px_3px_0px_#386641]'
  }
];

export interface AvatarConfig {
  emoji: string;
  name: string;
  price: number;
}

export const SHOP_AVATARS: AvatarConfig[] = [
  { emoji: '🐲', name: 'Elder Dragon', price: 100 },
  { emoji: '🧙‍♂️', name: 'Archmage', price: 120 },
  { emoji: '🦄', name: 'Unicorn', price: 150 },
  { emoji: '👑', name: 'Royal Crown', price: 200 },
  { emoji: '🐼', name: 'Zesty Panda', price: 100 },
  { emoji: '🦊', name: 'Sly Fox', price: 100 },
  { emoji: '🐯', name: 'Neon Tiger', price: 120 },
  { emoji: '🍩', name: 'Pixel Donut', price: 80 },
  { emoji: '🍕', name: 'Pizza Slice', price: 80 },
  { emoji: '💎', name: 'Blue Diamond', price: 150 },
  { emoji: '🌟', name: 'Mega Star', price: 150 }
];

interface CosmeticShopProps {
  stats: UserStats;
  onStatsChange: (stats: UserStats) => void;
  unlockedAvatars: string[];
  onUnlockAvatar: (avatar: string) => void;
  unlockedThemes: string[];
  onUnlockTheme: (themeId: string) => void;
  activeAvatar: string;
  onEquipAvatar: (avatar: string) => void;
  activeTheme: string;
  onEquipTheme: (themeId: string) => void;
  onBuyStreakFreeze: () => Promise<void>;
  onBuyAvatar: (emoji: string, price: number) => Promise<void>;
  onBuyTheme: (themeId: string, price: number) => Promise<void>;
}

export default function CosmeticShop({
  stats,
  onStatsChange,
  unlockedAvatars,
  onUnlockAvatar,
  unlockedThemes,
  onUnlockTheme,
  activeAvatar,
  onEquipAvatar,
  activeTheme,
  onEquipTheme,
  onBuyStreakFreeze,
  onBuyAvatar,
  onBuyTheme
}: CosmeticShopProps) {

  // Purchase Streak Freeze
  const handleBuyFreeze = async () => {
    playClickSound();
    await onBuyStreakFreeze();
    playSparkleSound();
  };

  // Purchase Avatar
  const handleBuyAvatar = async (av: AvatarConfig) => {
    playClickSound();
    await onBuyAvatar(av.emoji, av.price);
    playSparkleSound();
  };

  // Purchase Theme
  const handleBuyTheme = async (theme: ThemeConfig) => {
    playClickSound();
    await onBuyTheme(theme.id, theme.price);
    playSparkleSound();
  };

  return (
    <div className="flex flex-col gap-6">
      
      {/* Wallet Banner */}
      <div className="bg-[#ffeb3b]/10 border-2 border-[#121212] rounded-xl p-4 flex items-center justify-between shadow-[2px_2px_0px_#121212]">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-amber-600" />
          <span className="font-black text-sm uppercase tracking-wider text-gray-700">Arcade Token Shop</span>
        </div>
        <div className="flex items-center gap-1.5 bg-white border-2 border-[#121212] px-3 py-1 rounded-lg">
          <span className="text-sm">🪙</span>
          <span className="font-black text-sm text-amber-600">{stats.coins}</span>
        </div>
      </div>

      {/* STREAK FREEZE STORE SECTION */}
      <div className="bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-[#121212] rounded-xl p-4 shadow-[2px_2px_0px_#121212] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-500 fill-orange-400" />
            <h4 className="font-black text-sm text-[#121212] uppercase tracking-wide">Buy Streak Freeze</h4>
          </div>
          <p className="text-xs text-gray-600 mt-1">
            Protects your daily streak flame even if you skip a day of playing! You currently own <strong className="text-orange-600">{stats.streakFreezes}</strong> freezes.
          </p>
        </div>
        <button
          onClick={handleBuyFreeze}
          className="w-full sm:w-auto px-4 py-2.5 bg-[#4caf50] text-white font-black text-xs uppercase rounded-lg border-2 border-[#121212] shadow-[2px_2px_0px_#121212] active:translate-y-[2px] active:shadow-none cursor-pointer hover:bg-[#43a047] transition-all"
        >
          Buy: 150 🪙
        </button>
      </div>

      {/* AVATARS CATALOG */}
      <div>
        <h3 className="font-black text-xs uppercase text-gray-400 tracking-wider mb-3 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-purple-500" />
          Premium Avatars
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
          {SHOP_AVATARS.map((av) => {
            const isOwned = unlockedAvatars.includes(av.emoji);
            const isActive = activeAvatar === av.emoji;

            return (
              <div 
                key={av.emoji}
                className={`p-2.5 border-2 border-[#121212] rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#121212] transition-all bg-white`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{av.emoji}</span>
                  <div>
                    <div className="font-black text-xs text-[#121212] truncate max-w-[80px]">{av.name}</div>
                    <div className="text-[10px] text-gray-500 font-bold">{isOwned ? 'Owned' : `${av.price} 🪙`}</div>
                  </div>
                </div>

                <button
                  onClick={() => handleBuyAvatar(av)}
                  className={`px-2 py-1.5 rounded-lg border border-[#121212] font-black text-[10px] uppercase transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-[#4caf50] text-white'
                      : isOwned
                      ? 'bg-yellow-200 hover:bg-yellow-300 text-[#121212]'
                      : 'bg-white hover:bg-gray-100 text-[#121212]'
                  }`}
                >
                  {isActive ? (
                    <span className="flex items-center gap-1"><Check className="w-3 h-3" /> Active</span>
                  ) : isOwned ? (
                    'Equip'
                  ) : (
                    'Buy'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* VISUAL THEMES CATALOG */}
      <div>
        <h3 className="font-black text-xs uppercase text-gray-400 tracking-wider mb-3 flex items-center gap-1.5">
          <Palette className="w-4 h-4 text-[#ff3a3a]" />
          Visual Skins & Themes
        </h3>
        <div className="flex flex-col gap-2.5 max-h-[350px] overflow-y-auto pr-1">
          {THEMES.map((theme) => {
            const isOwned = unlockedThemes.includes(theme.id);
            const isActive = activeTheme === theme.id;

            return (
              <div
                key={theme.id}
                className={`p-3 border-2 border-[#121212] rounded-xl flex items-center justify-between shadow-[2px_2px_0px_#121212] bg-white`}
              >
                <div className="flex items-center gap-3">
                  {/* Theme circle preview */}
                  <div className={`w-8 h-8 rounded-lg ${theme.headerBg} border border-black shadow-[1px_1px_0px_black] flex items-center justify-center`}>
                    <span className="text-xs font-black">A</span>
                  </div>
                  <div>
                    <h4 className="font-black text-xs text-[#121212]">{theme.name}</h4>
                    <p className="text-[9px] text-gray-500 font-bold leading-none mt-1">
                      {isOwned ? 'Unlocked Skin' : `${theme.price} 🪙`}
                    </p>
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleBuyTheme(theme)}
                    className={`px-3 py-1.5 rounded-lg border border-[#121212] font-black text-[10px] uppercase transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#4caf50] text-white'
                        : isOwned
                        ? 'bg-yellow-200 hover:bg-yellow-300 text-[#121212]'
                        : 'bg-white hover:bg-gray-100 text-[#121212]'
                    }`}
                  >
                    {isActive ? (
                      <span className="flex items-center gap-1"><Check className="w-3 h-3" /> Equipped</span>
                    ) : isOwned ? (
                      'Apply'
                    ) : (
                      'Buy'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
