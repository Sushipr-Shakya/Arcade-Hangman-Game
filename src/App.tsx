import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import PrivacyPolicy from './pages/PrivacyPolicy';
import TermsAndConditions from './pages/TermsAndConditions';
import ContactUs from './pages/ContactUs';
import NotFound from './pages/NotFound';
import ErrorBoundary from './components/ErrorBoundary';

// Scroll to top on navigation helper
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

export default function App() {
  useEffect(() => {
    // Persistent Session Hydration verification on App Mount
    try {
      const activeUser = sessionStorage.getItem('hangy_active_session');
      if (activeUser) {
        const raw = localStorage.getItem(`hangy_user_${activeUser}`);
        if (raw) {
          const profile = JSON.parse(raw);
          console.log(`[App Mount Hydration] Loaded persistent session for user: ${activeUser}`, profile);
        }
      }
    } catch (e) {
      console.error('[App Mount Hydration] Failed to verify persistent session:', e);
    }

    // Purge legacy hardcoded keys to prevent cross-account contamination
    const legacyKeys = [
      'playtimeStats',
      'winRate',
      'hangmanData',
      'arcadeHangmanStats',
      'arcadeHangmanAchievements',
      'arcade_hangman_stats',
      'arcade_hangman_achievements'
    ];
    legacyKeys.forEach(key => {
      try {
        if (localStorage.getItem(key)) {
          localStorage.removeItem(key);
        }
      } catch (e) {
        console.error('Failed to purge legacy key ' + key, e);
      }
    });
  }, []);

  return (
    <ErrorBoundary>
      <Router>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<TermsAndConditions />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Router>
    </ErrorBoundary>
  );
}
