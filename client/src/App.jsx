import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import JaaliBackground from './components/JaaliBackground.jsx';
import BottomNav from './components/BottomNav.jsx';
import MoodPage from './pages/MoodPage.jsx';
import WatchPage from './pages/WatchPage.jsx';
import YouPage from './pages/YouPage.jsx';
import DeckPage from './pages/DeckPage.jsx';
import { MoodProvider } from './context/MoodContext.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <MoodProvider>
        <ScrollToTop />
        <JaaliBackground />
        <div className="app">
          <Routes>
            <Route path="/" element={<MoodPage />} />
            <Route path="/watch" element={<WatchPage />} />
            <Route path="/swipe" element={<DeckPage />} />
            <Route path="/you" element={<YouPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
        <BottomNav />
      </MoodProvider>
    </BrowserRouter>
  );
}
