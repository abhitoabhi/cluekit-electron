import React, { useState, useEffect, useCallback } from 'react';
import LoginPage from './pages/LoginPage';
import SetupPage from './pages/SetupPage';
import RecorderPage from './pages/RecorderPage';
import { supabase } from './lib/supabase';
import { fetchCredits } from './lib/api';

// ─── Page sizes (width × height) sent to main process ─────────────────────────
const PAGE_SIZES = {
  login:    { w: 420, h: 380 },
  setup:    { w: 420, h: 490 },
  recorder: { w: 960, h: 90 },
};

// ─── App (router & auth state) ────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState('login'); // 'login' | 'setup' | 'recorder'
  const [user, setUser] = useState(null);
  const [credits, setCredits] = useState(0);
  const [interviewContext, setInterviewContext] = useState(null);
  const [updateInfo, setUpdateInfo] = useState(null);

  // Sync token to main process and refresh user credit balance from Backend API or Supabase DB
  const syncUserAndCredits = useCallback(async (session) => {
    if (!session?.user) return;
    setUser(session.user);

    const token = session.access_token;
    const userId = session.user.id;
    const email = session.user.email;

    if (token) {
      window.copilot?.setSessionToken?.(token);

      try {
        const creditData = await fetchCredits(token, userId, email);
        if (creditData && typeof creditData.remaining_minutes === 'number') {
          setCredits(creditData.remaining_minutes);
        }
      } catch (err) {
        console.warn('[App] fetchCredits Error:', err);
      }
    }
  }, []);

  // Check initial Supabase session & register auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        syncUserAndCredits(session);
        setPage('setup');
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        syncUserAndCredits(session);
        setPage((prev) => (prev === 'login' ? 'setup' : prev));
      } else {
        setUser(null);
        setCredits(0);
        setPage('login');
      }
    });

    return () => subscription.unsubscribe();
  }, [syncUserAndCredits]);

  // Listen for auto-update availability notifications
  useEffect(() => {
    if (!window.copilot?.onUpdateAvailable) return;
    return window.copilot.onUpdateAvailable((info) => {
      if (info?.version) setUpdateInfo(info);
    });
  }, []);

  // Listen to live credit updates from backend (via WebSocket events in main process)
  useEffect(() => {
    if (!window.copilot?.onCreditsUpdated) return;

    return window.copilot.onCreditsUpdated((data) => {
      if (data && typeof data.remaining_minutes === 'number') {
        setCredits(data.remaining_minutes);
      }
    });
  }, []);

  // Listen for deep-link auth callbacks (cluekit://auth/callback#access_token=... or ?code=...)
  useEffect(() => {
    if (!window.copilot?.onAuthCallback) return;

    return window.copilot.onAuthCallback(async (rawUrl) => {
      try {
        if (!rawUrl) return;

        // Check for hash parameters (#access_token=...&refresh_token=...)
        if (rawUrl.includes('#')) {
          const hashString = rawUrl.split('#')[1];
          const params = new URLSearchParams(hashString);
          const accessToken = params.get('access_token');
          const refreshToken = params.get('refresh_token');

          if (accessToken && refreshToken) {
            const { data, error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            if (error) throw error;
            if (data?.session?.user) {
              setPage('setup');
              syncUserAndCredits(data.session);
            }
            return;
          }
        }

        // Check for search parameters (?code=...)
        if (rawUrl.includes('code=')) {
          let code = null;
          try {
            const urlObj = new URL(rawUrl);
            code = urlObj.searchParams.get('code');
          } catch {
            const match = rawUrl.match(/[?&]code=([^&#]+)/);
            code = match ? decodeURIComponent(match[1]) : null;
          }
          if (code) {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
            if (data?.session?.user) {
              setPage('setup');
              syncUserAndCredits(data.session);
            }
          }
        }
      } catch (err) {
        console.error('[auth-callback error]', err);
      }
    });
  }, [syncUserAndCredits]);

  // Logout handler
  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      setCredits(0);
      setPage('login');
    }
  };

  // Refresh credits automatically when Electron window regains focus (e.g. returning from browser checkout)
  useEffect(() => {
    const handleFocus = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          await syncUserAndCredits(session);
        }
      } catch (err) {
        console.warn('[App] Focus credit refresh failed:', err);
      }
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [syncUserAndCredits]);

  // Buy credits handler - opens web checkout with current session token
  const handleBuyCredits = async () => {
    const baseUrl = import.meta.env.VITE_BACKEND_URL || 'https://cluekit-backend.onrender.com';
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const checkoutUrl = token
        ? `${baseUrl}/credits#token=${encodeURIComponent(token)}`
        : `${baseUrl}/credits`;
      window.copilot?.openExternal?.(checkoutUrl);
    } catch {
      window.copilot?.openExternal?.(`${baseUrl}/credits`);
    }
  };

  // Resize the Electron window whenever the page changes
  useEffect(() => {
    const size = PAGE_SIZES[page];
    if (size) {
      window.copilot?.resizeWindow(size.w, size.h);
    }
    if (page !== 'recorder') {
      window.copilot?.setOpacity?.(1);
    }
  }, [page]);

  return (
    <>
      {updateInfo && page !== 'recorder' && (
        <div
          className="app-no-drag fixed bottom-2 left-2 right-2 z-[9999] flex items-center justify-between gap-2 rounded-lg bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-lg"
        >
          <span>Update v{updateInfo.version} is ready</span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                if (updateInfo.canAutoInstall) {
                  window.copilot?.installUpdate?.();
                } else if (updateInfo.downloadUrl) {
                  window.copilot?.openExternal?.(updateInfo.downloadUrl);
                }
              }}
              className="rounded bg-white px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-50"
            >
              {updateInfo.canAutoInstall ? 'Restart & Update' : 'Download'}
            </button>
            <button
              onClick={() => setUpdateInfo(null)}
              className="text-white/80 hover:text-white px-1"
              title="Dismiss"
            >
              ✕
            </button>
          </div>
        </div>
      )}
      {page === 'login' && (
        <LoginPage
          onLogin={() => setPage('setup')}
          user={user}
          credits={credits}
          onLogout={handleLogout}
          onBuyCredits={handleBuyCredits}
        />
      )}
      {page === 'setup' && (
        <SetupPage
          onStart={(ctx) => {
            setInterviewContext(ctx || null);
            setPage('recorder');
          }}
          user={user}
          credits={credits}
          setCredits={setCredits}
          onLogout={handleLogout}
          onBuyCredits={handleBuyCredits}
        />
      )}
      {page === 'recorder' && (
        <RecorderPage
          user={user}
          credits={credits}
          setCredits={setCredits}
          interviewContext={interviewContext}
          onStop={() => setPage('setup')}
          onLogout={handleLogout}
          onBuyCredits={handleBuyCredits}
        />
      )}
    </>
  );
}
