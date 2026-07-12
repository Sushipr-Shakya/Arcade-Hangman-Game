import React from 'react';
import { ShieldAlert, RefreshCw, Home } from 'lucide-react';

interface ServerErrorProps {
  error?: Error;
  resetErrorBoundary?: () => void;
}

export default function ServerError({ error, resetErrorBoundary }: ServerErrorProps) {
  const handleReboot = () => {
    if (resetErrorBoundary) {
      resetErrorBoundary();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div 
      id="server-error-page"
      className="min-h-screen w-full bg-[#0a0f1d] flex flex-col justify-between relative overflow-hidden text-white select-none font-bold"
      style={{
        backgroundImage: 'radial-gradient(circle at 50% 50%, #2e081c 0%, #090514 100%)'
      }}
    >
      {/* Decorative Grid Lines Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>

      {/* Top Header Bar */}
      <header className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between relative z-10 border-b-2 border-white/5 bg-[#090514]/30 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="text-lg font-black tracking-wider text-rose-500 uppercase skew-x-[-8deg] px-3 py-1 bg-black border-2 border-white/10 shadow-[2px_2px_0px_rgba(244,63,94,0.2)]">
            HANGY ARCADE 🎮
          </span>
        </div>
        <span className="text-xs uppercase tracking-widest text-gray-500 font-extrabold">
          STATUS: 500 CRITICAL OVERLOAD
        </span>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 relative z-10 py-12">
        <div className="max-w-md w-full bg-[#1c0f1c] border-3 border-gray-900 rounded-3xl p-8 text-center shadow-[6px_6px_0px_#090514] relative">
          {/* Warning Lights */}
          <div className="absolute top-4 left-4 w-3.5 h-3.5 bg-rose-500 rounded-full animate-ping"></div>
          <div className="absolute top-4 right-4 w-3.5 h-3.5 bg-rose-500 rounded-full animate-ping"></div>

          {/* Alarm Badge */}
          <div className="mx-auto w-16 h-16 bg-rose-500/10 border-2 border-rose-500 rounded-2xl flex items-center justify-center mb-6 shadow-[0_0_15px_rgba(244,63,94,0.3)]">
            <ShieldAlert className="w-10 h-10 text-rose-500 animate-pulse" />
          </div>

          <h1 className="text-4xl font-black text-white uppercase tracking-wider skew-x-[-4deg] mb-3">
            500 SYSTEM FAULT
          </h1>
          
          <h2 className="text-md font-extrabold text-rose-400 uppercase tracking-widest mb-6">
            CORE ENGINE TEMPORARILY JAMMED 🔥
          </h2>

          <p className="text-sm text-gray-400 font-medium mb-6 leading-relaxed">
            The cabinet CPU encountered a fatal instruction or rendering overflow. Attempting system reboot is highly recommended.
          </p>

          {error && (
            <div className="w-full bg-black/40 border-2 border-rose-950/20 rounded-xl p-3 mb-8 text-left overflow-x-auto text-[10px] font-mono text-rose-300 max-h-32 select-text">
              {error.message || error.toString()}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-3">
            <button 
              onClick={handleReboot}
              className="w-full bg-rose-500 hover:bg-rose-600 active:scale-95 text-white font-black uppercase py-3.5 px-6 rounded-2xl border-3 border-gray-900 shadow-[0_5px_0_#111827] flex items-center justify-center gap-2 text-sm tracking-wider transition-all"
            >
              <RefreshCw className="w-5 h-5 animate-spin" style={{ animationDuration: '3s' }} />
              REBOOT CABINET / RECOVERY
            </button>
            <a 
              href="/"
              className="w-full bg-gray-800 hover:bg-gray-700 active:scale-95 text-gray-300 font-black uppercase py-3 px-6 rounded-2xl border-3 border-gray-900 shadow-[0_5px_0_#111827] flex items-center justify-center gap-2 text-xs tracking-wider transition-all"
            >
              <Home className="w-4 h-4" />
              BACK TO ARCADE MAIN
            </a>
          </div>
        </div>
      </main>

      {/* Footer Navigation */}
      <footer className="w-full max-w-6xl mx-auto px-6 py-6 border-t-2 border-white/5 text-center relative z-20 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-bold text-gray-500 pb-8 select-none">
        <div>
          © {new Date().getFullYear()} Hangy Arcade. All rights reserved.
        </div>
        <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 uppercase tracking-wider font-black">
          <a href="/about" className="hover:text-white transition-colors">About Us</a>
          <a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a>
          <a href="/terms" className="hover:text-white transition-colors">Terms of Service</a>
          <a href="/contact" className="hover:text-white transition-colors">Contact Us</a>
        </div>
      </footer>
    </div>
  );
}
