import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';

export default function TermsAndConditions() {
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
            Terms of Service 📝
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 relative z-10">
        <article className="bg-white border-4 border-[#121212] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0px_#121212] flex flex-col gap-6">
          
          <header className="border-b-4 border-[#121212] pb-6">
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              Terms & Conditions
            </h2>
            <p className="text-sm font-bold text-gray-500 mt-2">
              Last Updated: July 11, 2026. Rules, requirements, and regulations for using the Hangy platform.
            </p>
          </header>

          <div className="flex flex-col gap-6 text-sm text-gray-700 font-bold leading-relaxed">
            
            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#ff3a3a]" />
                1. Acceptance of Terms
              </h3>
              <p>
                By accessing, playing, or registering an account on Hangy, you agree to comply with and be bound by these Terms and Conditions. If you do not agree with any part of these rules, you are prohibited from utilizing this website.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                2. Code of Conduct
              </h3>
              <p>
                To maintain a safe, welcoming, and fun environment for all players (especially children and families), you agree to:
              </p>
              <ul className="list-disc list-inside ml-4 flex flex-col gap-1.5">
                <li>Avoid using offensive, hateful, or inappropriate names in multiplayer rooms or profile setups.</li>
                <li>Refrain from spamming or harassment in multiplayer live lobbies.</li>
                <li>Not exploit, cheat, or manipulate API requests to artificially inflate XP scores or coins.</li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                3. Intellectual Property
              </h3>
              <p>
                All elements of the game design, custom branding, layout styles, retro assets, audios, and source code are the intellectual property of Hangy and its authors. Re-packaging, cloning, or commercializing these materials without explicit written consent is strictly prohibited.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                4. Disclaimer of Warranty
              </h3>
              <p>
                Hangy is provided "as is" and "as available" without warranties of any kind. We do not guarantee that the server will be online uninterrupted or that your local/server stats will never experience syncing discrepancies. We reserve the right to reset databases or adjust shop pricing at any time.
              </p>
            </section>

          </div>
        </article>
      </main>

    </div>
  );
}
