import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import JaaliBackground from './components/JaaliBackground.jsx';
import BottomNav from './components/BottomNav.jsx';
import NowPlayingBar from './components/NowPlayingBar.jsx';
import MoodPage from './pages/MoodPage.jsx';
import WatchPage from './pages/WatchPage.jsx';
import ListenPage from './pages/ListenPage.jsx';
import JourneyPage from './pages/JourneyPage.jsx';
import YouPage from './pages/YouPage.jsx';
import TonightPage from './pages/TonightPage.jsx';
import SpotifyPage from './pages/SpotifyPage.jsx';
import DeckPage from './pages/DeckPage.jsx';
import { MoodProvider } from './context/MoodContext.jsx';
import { PlayerProvider } from './context/PlayerContext.jsx';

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
          <PlayerProvider>
            <ScrollToTop />
            <JaaliBackground />
            <div className="app">
              <Routes>
                <Route path="/" element={<MoodPage />} />
                <Route path="/watch" element={<WatchPage />} />
                <Route path="/listen" element={<ListenPage />} />
                <Route path="/journey" element={<JourneyPage />} />
                <Route path="/you" element={<YouPage />} />
                <Route path="/tonight" element={<TonightPage />} />
                <Route path="/spotify" element={<SpotifyPage />} />
                <Route path="/swipe" element={<DeckPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
            <NowPlayingBar />
            <BottomNav />
          </PlayerProvider>
      </MoodProvider>
    </BrowserRouter>
  );
}
