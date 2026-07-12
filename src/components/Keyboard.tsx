import React, { useEffect } from 'react';
import { playClickSound } from '../utils/audio';

interface KeyboardProps {
  guessedLetters: string[];
  correctLetters: string[];
  incorrectLetters: string[];
  onKeySelect: (letter: string) => void;
  disabled?: boolean;
}

const KEYS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M']
];

export default function Keyboard({
  guessedLetters,
  correctLetters,
  incorrectLetters,
  onKeySelect,
  disabled = false
}: KeyboardProps) {
  
  // Connect physical desktop keyboard keys
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      // Match A-Z only, and verify they are not already clicked
      if (/^[A-Z]$/.test(key) && !guessedLetters.includes(key)) {
        playClickSound();
        onKeySelect(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [guessedLetters, onKeySelect, disabled]);

  const getKeyStyles = (char: string) => {
    const isGuessed = guessedLetters.includes(char);
    const isCorrect = correctLetters.includes(char);
    const isIncorrect = incorrectLetters.includes(char);

    if (isCorrect) {
      return 'bg-[#4caf50] text-white border-b-0 translate-y-[3px] shadow-[0px_1px_0px_#121212] cursor-not-allowed opacity-90';
    }
    if (isIncorrect) {
      return 'bg-[#757575] text-[#b0bec5] border-b-0 translate-y-[3px] shadow-[0px_1px_0px_#121212] cursor-not-allowed opacity-50 line-through';
    }
    return 'bg-[#ff3a3a] hover:bg-[#ff5252] text-white hover:scale-[1.05] active:scale-[0.98] active:translate-y-[2px] active:shadow-[1px_1px_0px_#121212] shadow-[3px_3px_0px_#121212]';
  };

  const handleKeyClick = (char: string) => {
    if (disabled || guessedLetters.includes(char)) return;
    playClickSound();
    onKeySelect(char);
  };

  return (
    <div id="virtual-keyboard" className="w-full max-w-2xl flex flex-col gap-1.5 sm:gap-2.5 p-2 sm:p-4 bg-white border-3 border-[#121212] rounded-2xl shadow-[4px_4px_0px_#121212] select-none">
      {KEYS.map((row, rowIdx) => (
        <div key={rowIdx} className="flex justify-center gap-1 sm:gap-2">
          {row.map((char) => {
            const isClicked = guessedLetters.includes(char);
            return (
              <button
                key={char}
                id={`kbd-btn-${char.toLowerCase()}`}
                disabled={disabled || isClicked}
                onClick={() => handleKeyClick(char)}
                className={`
                  ${getKeyStyles(char)}
                  h-9 min-[375px]:h-11 sm:h-12 flex-1 max-w-[48px] flex items-center justify-center font-black rounded-xl border-2 border-[#121212] transition-all duration-75 text-[11px] min-[375px]:text-sm sm:text-base cursor-pointer
                `}
              >
                {char}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
