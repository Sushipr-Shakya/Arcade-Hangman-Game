import React, { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, RotateCcw, X, BookOpen, GraduationCap } from 'lucide-react';

interface EducationalPopupProps {
  word: string;
  category: string;
  isWon: boolean;
  onClose: () => void;
  onPlayAgain: () => void;
}

const LOADING_TIPS = [
  "Consulting the Gemini Oracle...",
  "Flipping through the cosmic dictionary...",
  "Summoning word history...",
  "Deciphering ancient syllables...",
  "Dusting off the arcade encyclopedia...",
  "Analyzing semantic structures..."
];

export default function EducationalPopup({
  word,
  category,
  isWon,
  onClose,
  onPlayAgain
}: EducationalPopupProps) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<{ definition: string; trivia: string }>({
    definition: '',
    trivia: ''
  });
  const [tipIdx, setTipIdx] = useState(0);

  // Cycle tips while loading
  useEffect(() => {
    if (!loading) return;
    const interval = setInterval(() => {
      setTipIdx((prev) => (prev + 1) % LOADING_TIPS.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [loading]);

  // Fetch from Gemini server API
  useEffect(() => {
    let active = true;
    const fetchFacts = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/gemini/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word, category })
        });
        const json = await response.json();
        if (active) {
          setData({
            definition: json.definition || 'A mystery word waiting to be discovered!',
            trivia: json.trivia || 'This word has unique characteristics, try solving more categories to find secrets!'
          });
          setLoading(false);
        }
      } catch (e) {
        if (active) {
          setData({
            definition: 'A secret mystery word waiting to be uncovered!',
            trivia: 'No trivia available right now, but you did an amazing job!'
          });
          setLoading(false);
        }
      }
    };

    fetchFacts();
    return () => {
      active = false;
    };
  }, [word, category]);

  return (
    <div id="edu-overlay" className="fixed inset-0 z-50 bg-[#121212]/75 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Container */}
      <div
        id="edu-modal"
        className="relative bg-white border-4 border-[#121212] rounded-3xl shadow-[8px_8px_0px_#121212] w-full max-w-lg overflow-hidden animate-[bounce_0.35s_ease-out]"
      >
        {/* Colorful header band */}
        <div className={`p-5 text-white font-black uppercase text-center border-b-4 border-[#121212] flex items-center justify-between ${
          isWon ? 'bg-[#4caf50]' : 'bg-[#ff3a3a]'
        }`}>
          <div className="flex items-center gap-2">
            <Sparkles className="w-6 h-6 animate-spin text-[#ffeb3b]" />
            <span className="text-xl tracking-wider select-none">
              {isWon ? '🎉 VICTORY WORD SUMMARY' : '💀 DEFEAT WORD SUMMARY'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg border-2 border-white hover:bg-black/20 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 text-white" />
          </button>
        </div>

        {/* Word Showcase */}
        <div className="p-6 text-center bg-[#5ae0ff]/20 border-b-3 border-[#121212] relative">
          <div className="text-xs uppercase font-black text-[#006699] tracking-widest bg-white border border-[#121212] rounded-full px-3 py-1 inline-block mb-2 shadow-[1px_1px_0px_#121212]">
            Category: {category}
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-[#121212] tracking-wider select-text drop-shadow-[1px_1px_0px_rgba(255,255,255,1)]">
            "{word.toUpperCase()}"
          </h2>
        </div>

        {/* Dynamic Gemini details */}
        <div className="p-6 flex flex-col gap-5 max-h-96 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-10 gap-4">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-t-[#ff3a3a] border-r-transparent border-b-[#006699] border-l-transparent animate-spin"></div>
                <div className="absolute inset-2 rounded-full border-4 border-t-transparent border-r-[#ff3385] border-b-transparent border-l-transparent animate-spin [animation-direction:reverse]"></div>
              </div>
              <p className="text-sm font-black text-[#121212] animate-pulse text-center tracking-wide">
                {LOADING_TIPS[tipIdx]}
              </p>
            </div>
          ) : (
            <>
              {/* Definition card */}
              <div className="p-4 bg-white border-2 border-[#121212] rounded-xl shadow-[3px_3px_0px_#121212] flex gap-3.5 items-start">
                <div className="p-2 rounded-lg bg-[#5ae0ff]/30 border border-[#121212] text-[#006699] shrink-0">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs uppercase font-black tracking-widest text-[#006699] mb-1">
                    Dictionary Definition
                  </h4>
                  <p className="text-sm text-[#121212] font-medium leading-relaxed select-text">
                    {data.definition}
                  </p>
                </div>
              </div>

              {/* Trivia card */}
              <div className="p-4 bg-white border-2 border-[#121212] rounded-xl shadow-[3px_3px_0px_#121212] flex gap-3.5 items-start">
                <div className="p-2 rounded-lg bg-[#ffeb3b]/40 border border-[#121212] text-[#d4af37] shrink-0">
                  <GraduationCap className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <h4 className="text-xs uppercase font-black tracking-widest text-amber-700 mb-1">
                    Fascinating Trivia Fact
                  </h4>
                  <p className="text-sm text-[#121212] font-medium leading-relaxed select-text">
                    {data.trivia}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Buttons / Actions */}
        <div className="p-5 border-t-4 border-[#121212] bg-gray-50 flex flex-col sm:flex-row gap-3">
          <button
            onClick={onPlayAgain}
            className="flex-1 py-3 bg-[#ff3a3a] hover:bg-[#ff5252] text-white font-black text-sm uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0px_#121212] hover:scale-[1.02] active:scale-[0.98] active:translate-y-[2px] active:shadow-[1px_1px_0px_#121212] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Play Next Round
          </button>
          
          <button
            onClick={onClose}
            className="sm:w-36 py-3 bg-[#006699] hover:bg-[#0081c3] text-white font-black text-sm uppercase tracking-wider rounded-xl border-2 border-[#121212] shadow-[3px_3px_0px_#121212] hover:scale-[1.02] active:scale-[0.98] active:translate-y-[2px] active:shadow-[1px_1px_0px_#121212] transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            Close facts
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
