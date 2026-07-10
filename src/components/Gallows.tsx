import React from 'react';

interface GallowsProps {
  mistakes: number;
  maxMistakes?: number;
}

export default function Gallows({ mistakes, maxMistakes = 6 }: GallowsProps) {
  // Thick, vibrant cartoonish SVG drawing for Hangman
  // Every stroke is thick ink-black (width: 8px) with round caps.

  const renderCharacter = () => {
    const parts = [];

    // Stage 1: Head (Vibrant yellow emoji/candy style circle with facial expression!)
    if (mistakes >= 1) {
      let expression = (
        <g id="face-worried">
          {/* Eyes */}
          <ellipse cx="140" cy="98" rx="2.5" ry="4" fill="#121212" />
          <ellipse cx="160" cy="98" rx="2.5" ry="4" fill="#121212" />
          {/* Worried mouth */}
          <path d="M 144 112 Q 150 106 156 112" stroke="#121212" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );

      if (mistakes >= 5) {
        expression = (
          <g id="face-dizzy">
            {/* X Eyes */}
            <path d="M 136 94 L 144 102 M 144 94 L 136 102" stroke="#121212" strokeWidth="3" strokeLinecap="round" />
            <path d="M 156 94 L 164 102 M 164 94 L 156 102" stroke="#121212" strokeWidth="3" strokeLinecap="round" />
            {/* Open mouth */}
            <circle cx="150" cy="112" r="4.5" fill="#121212" />
          </g>
        );
      }

      parts.push(
        <g key="head" className="animate-bounce">
          {/* Yellow Candy Face */}
          <circle cx="150" cy="102" r="22" fill="#ffeb3b" stroke="#121212" strokeWidth="5" />
          {/* Red Cheeks */}
          <circle cx="134" cy="106" r="3" fill="#ff4081" />
          <circle cx="166" cy="106" r="3" fill="#ff4081" />
          {expression}
        </g>
      );
    }

    // Stage 2: Torso (A cool cyan arcade-hero shirt!)
    if (mistakes >= 2) {
      parts.push(
        <g key="torso">
          {/* Shirt */}
          <path d="M 132 124 L 168 124 L 162 170 L 138 170 Z" fill="#40c4ff" stroke="#121212" strokeWidth="5" strokeLinejoin="round" />
          {/* Logo star on shirt */}
          <polygon points="150,138 152,144 158,144 153,148 155,154 150,150 145,154 147,148 142,144 148,144" fill="#ff3a3a" />
        </g>
      );
    }

    // Stage 3: Left Arm (Vibrant pink candy sleeve waving/hanging)
    if (mistakes >= 3) {
      parts.push(
        <path
          key="left-arm"
          d="M 132 130 C 115 130, 110 145, 115 155"
          fill="none"
          stroke="#121212"
          strokeWidth="6"
          strokeLinecap="round"
        />
      );
    }

    // Stage 4: Right Arm
    if (mistakes >= 4) {
      parts.push(
        <path
          key="right-arm"
          d="M 168 130 C 185 130, 190 145, 185 155"
          fill="none"
          stroke="#121212"
          strokeWidth="6"
          strokeLinecap="round"
        />
      );
    }

    // Stage 5: Left Leg (Pants + boot)
    if (mistakes >= 5) {
      parts.push(
        <g key="left-leg">
          <path d="M 142 170 L 134 205" stroke="#121212" strokeWidth="6" strokeLinecap="round" />
          <path d="M 134 205 L 124 205" stroke="#121212" strokeWidth="8" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    // Stage 6: Right Leg (Pants + boot)
    if (mistakes >= 6) {
      parts.push(
        <g key="right-leg">
          <path d="M 158 170 L 166 205" stroke="#121212" strokeWidth="6" strokeLinecap="round" />
          <path d="M 166 205 L 176 205" stroke="#121212" strokeWidth="8" strokeLinecap="round" fill="none" />
        </g>
      );
    }

    return parts;
  };

  return (
    <div id="gallows-container" className="flex flex-col items-center justify-center p-6 bg-white border-3 border-[#121212] rounded-2xl shadow-[4px_4px_0px_#121212] w-full max-w-sm aspect-square relative overflow-hidden">
      {/* Cartoon Background Grid Lines for that Retro Comic Feel */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(to_right,#121212_1px,transparent_1px),linear-gradient(to_bottom,#121212_1px,transparent_1px)] bg-[size:20px_20px]"></div>

      {/* Speed lines in corner */}
      <div className="absolute top-2 left-2 flex flex-col gap-1 opacity-25">
        <div className="h-1 w-12 bg-[#121212] rounded-full"></div>
        <div className="h-1 w-8 bg-[#121212] rounded-full"></div>
      </div>

      <svg
        viewBox="0 0 240 240"
        className="w-full h-full max-h-64 drop-shadow-[2px_2px_0px_rgba(18,18,18,0.1)] relative z-10"
      >
        {/* Gallows Stand (Vibrant Purple/Blue thick beams!) */}
        <g id="gallows-stand">
          {/* Base hill */}
          <path d="M 20 220 L 220 220" stroke="#121212" strokeWidth="8" strokeLinecap="round" />
          <path d="M 40 220 Q 80 205 120 220" stroke="#121212" strokeWidth="5" fill="#81c784" strokeLinecap="round" />
          
          {/* Vertical pole */}
          <path d="M 70 220 L 70 40" stroke="#121212" strokeWidth="8" strokeLinecap="round" />
          
          {/* Horizontal beam */}
          <path d="M 66 40 L 154 40" stroke="#121212" strokeWidth="8" strokeLinecap="round" />
          
          {/* Corner support brace */}
          <path d="M 70 80 L 110 40" stroke="#121212" strokeWidth="6" strokeLinecap="round" />
          
          {/* Rope hook and loop (Coral pink/red fun marker hook) */}
          <path d="M 150 40 L 150 70" stroke="#ff3a3a" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* Dynamic Hangman character */}
        <g id="hangman-character">
          {renderCharacter()}
        </g>
      </svg>

      {/* Mistakes Counter HUD */}
      <div className="mt-4 px-4 py-1.5 bg-[#006699] text-white border-2 border-[#121212] font-black text-xs uppercase tracking-wider rounded-lg shadow-[2px_2px_0px_#121212] z-10">
        Mistakes: <span className="text-[#ffeb3b]">{mistakes}</span> / {maxMistakes}
      </div>
    </div>
  );
}
