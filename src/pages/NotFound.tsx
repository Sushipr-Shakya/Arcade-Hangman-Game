import React from 'react';
import { Link } from 'react-router-dom';
import { Home, RefreshCw, AlertTriangle } from 'lucide-react';

export default function NotFound() {
  return (
    <div 
      id="not-found-page"
      className="min-h-screen w-full bg-[#0a0f1d] flex flex-col justify-between relative overflow-hidden text-white select-none font-bold"
      style={{
        backgroundImage: 'radial-gradient(circle at 50% 50%, #1e1b4b 0%, #090514 100%)'
      }}
    >
      {/* Decorative Grid Lines Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>

      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between relative z-10 border-b-2 border-white/5 bg-[#090514]/30 backdrop-blur-md">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-lg font-black tracking-wider text-red-500 uppercase skew-x-[-8deg] px-3 py-1 bg-black border-2 border-white/10 shadow-[2px_2px_0px_rgba(239,68,68,0.2)]">
            HANGY ARCADE 🎮
          </span>
        </Link>
        <span className="text-xs uppercase tracking-widest text-gray-500 font-extrabold">
          STATUS: 404 NOT FOUND
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 relative z-10 py-12">
        <div className="max-w-md w-full bg-[#110e24] border-3 border-gray-900 rounded-3xl p-8 text-center shadow-[6px_6px_0px_#090514] relative">
          {/* Neon Glow Accents */}
          <div className="absolute -top-1.5 -left-1.5 w-4 h-4 bg-red-500 rounded-full animate-ping opacity-75"></div>
          <div className="absolute -bottom-1.5 -right-1.5 w-4 h-4 bg-amber-500 rounded-full animate-pulse"></div>

          {/* Icon Badge */}
          <div className="mx-auto w-16 h-16 bg-red-500/10 border-2 border-red-500 rounded-2xl flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(239,68,68,0.2)] animate-bounce">
            <AlertTriangle className="w-10 h-10 text-red-500" />
          </div>

          <h1 className="text-5xl font-black text-white uppercase tracking-wider skew-x-[-4deg] mb-3">
            404 ERROR
          </h1>
          
          <h2 className="text-lg font-extrabold text-red-400 uppercase tracking-widest mb-6">
            PAGE WAS EATEN BY GLITCH 👾
          </h2>

          <p className="text-sm text-gray-400 font-medium mb-8 leading-relaxed">
            The cabinet you are trying to play is currently out of order or does not exist in this directory. Reset the system to resume.
          </p>

          {/* Retro Blinking Insert Coin Action Button */}
          <div className="flex flex-col gap-3">
            <Link 
              to="/" 
              className="w-full bg-red-500 hover:bg-red-600 active:scale-95 text-white font-black uppercase py-3.5 px-6 rounded-2xl border-3 border-gray-900 shadow-[0_5px_0_#111827] flex items-center justify-center gap-2 text-sm tracking-wider transition-all"
            >
              <Home className="w-5 h-5" />
              INSERT COIN / GO HOME
            </Link>
            <button 
              onClick={() => window.location.reload()}
              className="w-full bg-gray-800 hover:bg-gray-700 active:scale-95 text-gray-300 font-black uppercase py-3 px-6 rounded-2xl border-3 border-gray-900 shadow-[0_5px_0_#111827] flex items-center justify-center gap-2 text-xs tracking-wider transition-all"
            >
              <RefreshCw className="w-4 h-4" />
              RELOAD CABINET
            </button>
          </div>
        </div>
      </main>

      {/* Footer Navigation */}
      <footer className="w-full max-w-6xl mx-auto px-6 py-6 border-t-2 border-white/5 text-center relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold text-gray-500 pb-8 select-none">
        <div>
          © {new Date().getFullYear()} Hangy Arcade. All rights reserved.
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 uppercase tracking-wider font-black">
          <Link to="/about" className="hover:text-white transition-colors">About Us</Link>
          <Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
          <Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
          <Link to="/contact" className="hover:text-white transition-colors">Contact Us</Link>
        </div>
      </footer>
    </div>
  );
}
