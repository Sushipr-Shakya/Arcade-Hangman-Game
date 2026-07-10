import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default function PrivacyPolicy() {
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
            Privacy Policy 🛡️
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 relative z-10">
        <article className="bg-white border-4 border-[#121212] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0px_#121212] flex flex-col gap-6">
          
          <header className="border-b-4 border-[#121212] pb-6">
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              Privacy Policy
            </h2>
            <p className="text-sm font-bold text-gray-500 mt-2">
              Last Updated: July 11, 2026. Learn how we collect, store, and safeguard player data.
            </p>
          </header>

          <div className="flex flex-col gap-6 text-sm text-gray-700 font-bold leading-relaxed">
            
            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212] flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-orange-500" />
                1. Data Collection & Use
              </h3>
              <p>
                Hangy is committed to protecting your privacy. We collect minimal personal information to provide you with the best gameplay experience:
              </p>
              <ul className="list-disc list-inside ml-4 flex flex-col gap-1.5">
                <li><strong>Profile Accounts:</strong> When creating an account, we collect your username and password (which is securely hashed). This is used strictly to sync game statistics, streaks, and customization shop purchases.</li>
                <li><strong>Guest Mode:</strong> If you play as a guest, your stats are stored locally in your browser's Local Storage, and no data is sent to our servers.</li>
                <li><strong>Multiplayer Data:</strong> Live chat messages and bleep triggers in custom multiplayer rooms are volatile and are not logged or stored on our servers.</li>
              </ul>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                2. Storage Security
              </h3>
              <p>
                We use secure databases and industry-standard practices to protect your data from unauthorized access. Your account password is encrypted before writing to storage. We do not sell, trade, or distribute your account credentials or game statistics to any third-party marketing services.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                3. Cookies & Browser Storage
              </h3>
              <p>
                We utilize browser Local Storage and minimal session tokens (cookies) strictly for essential game mechanics, such as keeping you logged in across browser refreshes and saving your offline guest game scores. We do not use tracking or advertising cookies.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h3 className="text-xl font-black uppercase text-[#121212]">
                4. Your Rights & Contacts
              </h3>
              <p>
                You have the right to request the complete deletion of your account and all associated statistics at any time. To request deletion, or if you have any questions regarding our data policies, please reach out to us via our Contact Page.
              </p>
            </section>

          </div>
        </article>
      </main>

    </div>
  );
}
