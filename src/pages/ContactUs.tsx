import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Send } from 'lucide-react';

export default function ContactUs() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !subject || !message) return;

    setIsSubmitting(true);
    setError('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, email, subject, message }),
      });

      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch (e) {
        console.error('Failed to parse response as JSON:', rawText);
        throw new Error('Invalid server response format.');
      }

      if (!res.ok) {
        throw new Error(data.error || 'Failed to transmit message.');
      }

      setIsSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Server connection failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            Contact Us ✉️
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-6 relative z-10">
        <article className="bg-white border-4 border-[#121212] rounded-3xl p-6 sm:p-10 shadow-[8px_8px_0px_#121212] flex flex-col gap-6">
          
          <header className="border-b-4 border-[#121212] pb-6">
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              Get In Touch
            </h2>
            <p className="text-sm font-bold text-gray-500 mt-2">
              Have suggestions, found a bug, or want to say hello? Send us a bleep!
            </p>
          </header>

          {isSubmitted ? (
            <div className="bg-green-50 border-3 border-green-500 rounded-2xl p-6 text-center flex flex-col items-center gap-3 animate-[bounce_0.4s_ease-out]">
              <div className="w-12 h-12 rounded-full bg-green-500 border-2 border-[#121212] flex items-center justify-center shadow-[2px_2px_0px_#121212] text-white">
                <Check className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black uppercase tracking-wide">Message Transmitted!</h3>
              <p className="text-xs text-green-800 font-bold leading-normal">
                Thank you for contacting Hangy! Our system has successfully queued your query. We will respond within 48 hours.
              </p>
              <button 
                onClick={() => setIsSubmitted(false)}
                className="mt-2 px-4 py-2 bg-white border-2 border-[#121212] rounded-xl shadow-[2px_2px_0px_#121212] hover:bg-gray-100 font-black text-xs uppercase cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-left">
              {error && (
                <div className="bg-red-50 border-3 border-red-500 rounded-xl p-3 text-xs font-bold text-red-800 uppercase animate-pulse">
                  ⚠️ {error}
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black uppercase text-gray-600">Your Name</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Gamer One"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-gray-50 border-3 border-[#121212] rounded-xl px-4 py-3 font-bold text-sm focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black uppercase text-gray-600">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-gray-50 border-3 border-[#121212] rounded-xl px-4 py-3 font-bold text-sm focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black uppercase text-gray-600">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Bug Report, Feedback, Support"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="bg-gray-50 border-3 border-[#121212] rounded-xl px-4 py-3 font-bold text-sm focus:outline-none focus:bg-white"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-black uppercase text-gray-600">Message</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write your feedback or bug report here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="bg-gray-50 border-3 border-[#121212] rounded-xl px-4 py-3 font-bold text-sm focus:outline-none focus:bg-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 py-3.5 bg-[#ff3a3a] hover:bg-[#ff5b5b] text-white border-3 border-[#121212] rounded-2xl shadow-[4px_4px_0px_#121212] active:translate-y-[2px] active:shadow-[2px_2px_0px_#121212] transition-all flex items-center justify-center gap-2 font-black text-sm uppercase tracking-wide cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4 fill-white" />
                {isSubmitting ? 'SENDING...' : 'Transmit Message'}
              </button>
            </form>
          )}
        </article>
      </main>

    </div>
  );
}
