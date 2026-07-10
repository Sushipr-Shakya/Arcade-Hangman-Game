import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles, Trophy, Users } from 'lucide-react';

export default function AboutUs() {
  return (
    <div className="min-h-screen bg-[#5ae0ff] text-[#121212] font-sans flex flex-col relative overflow-hidden pb-10">
      
      {/* Background speed lines */}
      <div className="absolute inset-0 opacity-[0.08] pointer-events-none bg-[linear-gradient(to_right,#121212_2px,transparent_2px),linear-gradient(to_bottom,#121212_2px,transparent_2px)] bg-[size:32px_32px] z-0"></div>
      
      <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-10 z-0">
        <div className="absolute top-1/4 left-0 w-96 h-2 bg-white rounded-full -rotate-45 transform -translate-x-32 animate-pulse"></div>
        <div className="absolute top-2/3 right-0 w-80 h-3 bg-white rounded-full -rotate-45 transform translate-x-32 animate-pulse delay-700"></div>
      </div>

      {/* TOP HEADER */}
      <header className="w-full max-w-6xl mx-auto px-4 pt-4 pb-1 relative z-30">
        <div className="bg-white border-3 border-[#121212] rounded-2xl p-3 sm:p-4 shadow-[3px_3px_0px_#121212] flex items-center justify-between gap-3 select-none">
          <Link 
            to="/" 
            className="flex items-center gap-2 px-3 py-1.5 bg-[#006699] hover:bg-[#0081c3] text-white border-2 border-[#121212] rounded-xl shadow-[2px_2px_0px_#121212] active:translate-y-[1px] text-xs font-black uppercase transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Game
          </Link>
          
          <h1 className="text-lg sm:text-xl font-black text-white uppercase tracking-wider skew-x-[-8deg] px-3 py-1 bg-[#ff3a3a] border-2 border-[#121212] shadow-[2px_2px_0px_#121212]">
            About Hangy 🎮
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 relative z-10">
        <article className="bg-white border-4 border-[#121212] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0px_#121212] flex flex-col gap-6">
          
          <header className="border-b-4 border-[#121212] pb-6">
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              About Our Hangman Game Lobbies!
            </h2>
            <p className="text-sm font-bold text-gray-500 mt-2">
              Learn the history, vision, and mechanics behind the ultimate word guesser experience.
            </p>
          </header>

          <div className="flex flex-col gap-6 text-sm text-gray-700 font-bold leading-relaxed">
            
            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500 fill-yellow-400" />
                Our Vision
              </h3>
              <p>
                Hangy was created to breathe new life into the traditional paper-and-pencil hangman game that has entertained generations in classrooms and households worldwide. We believe that word games should be both highly educational and intensely engaging. By wrapping classic word puzzle mechanics in a vibrant, neon-retro arcade wrapper, we have built a platform where students, kids, and adults alike can level up their vocabulary while having pure arcade-style fun.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212] flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#ff3a3a]" />
                Gamified Word Learning
              </h3>
              <p>
                Unlike basic online hangman games, Hangy introduces a robust gamification layer designed to reward player curiosity. As you successfully solve words across our 30 diverse categories, you earn experience points (XP) and unlock profiles levels. We have built an expansive achievement locker with over 100 collectible badges and trophies, encouraging players to explore categories they might otherwise avoid.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#006699]" />
                Bringing People Together
              </h3>
              <p>
                In addition to our robust single-player modes (Classic, Time Attack Sprint, and Daily Words), Hangy offers real-time multiplayer arenas. Players can spawn private rooms, exchange room codes, and test their skills against friends and classmates. We are committed to fostering social interaction, which is why our multiplayer rooms feature live chat, sound alerts, and bouncing emoji reactions.
              </p>
            </section>

            <section className="border-t-2 border-[#121212] pt-6 flex flex-col gap-2">
              <h3 className="text-lg font-black uppercase text-[#121212]">
                Meet the Team
              </h3>
              <p>
                We are a small, passionate group of developers, educators, and gamers who love creating accessible web applications. Our word database is strictly hand-curated to ensure spelling accuracy, child safety, and high educational value. Thank you for playing Hangy, and we hope you enjoy guessing!
              </p>
            </section>

          </div>
        </article>
      </main>

    </div>
  );
}
