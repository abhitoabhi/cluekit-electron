import React, { useState, useEffect } from 'react';
import FormHeader from '../components/FormHeader';
import { supabase } from '../lib/supabase';

// ─── Google G SVG ─────────────────────────────────────────────────────────────
function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function LoginPage({ onLogin, user, credits, onLogout, onBuyCredits }) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Reset loading state if user returns to window or signs out
  useEffect(() => {
    const resetLoading = () => setLoading(false);
    window.addEventListener('focus', resetLoading);
    return () => window.removeEventListener('focus', resetLoading);
  }, []);

  const handleGoogleLogin = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const backendBase = import.meta.env.VITE_BACKEND_URL || 'https://cluekit-backend.onrender.com';
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${backendBase}/auth/desktop-callback`,
          skipBrowserRedirect: true,
        },
      });

      if (error) {
        throw error;
      }

      if (data?.url) {
        window.copilot?.openExternal?.(data.url);
        setTimeout(() => setLoading(false), 1500);
      } else {
        setLoading(false);
        onLogin?.();
      }
    } catch (err) {
      console.error('[Google login error]', err);
      setErrorMsg(err?.message || 'Login failed. Check your Supabase configuration.');
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full bg-white border border-gray-100 rounded-lg overflow-hidden text-text-primary font-[Inter] relative" style={{ boxShadow: '0 4px 24px rgba(0,0,0,0.08)' }}>
      <FormHeader
        user={user}
        credits={credits}
        onLogout={onLogout}
        onBuyCredits={onBuyCredits}
      />

      {/* Subtle glow orb */}
      <div
        className="absolute w-[200px] h-[200px] rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(79,111,224,0.06) 0%, transparent 70%)',
          top: '40%',
          left: '50%',
          transform: 'translateX(-50%)',
        }}
      />

      {/* Body */}
      <div className="flex flex-col items-center justify-center flex-1 px-7 pb-8 pt-7 gap-5 animate-fade-up">
        {/* App title */}
        <h1 className="text-[22px] font-bold tracking-[-0.03em] m-0 shimmer-text text-center">
          ClueKit AI
        </h1>

        {/* Subtitle */}
        <p className="text-[12px] text-text-secondary text-center leading-relaxed max-w-[260px] m-0">
          Login to your ClueKit AI account to start your interview.
        </p>

        {errorMsg && (
          <p className="text-[11px] text-red-500 text-center m-0 bg-red-50 px-3 py-1.5 rounded-md border border-red-100 max-w-[280px]">
            {errorMsg}
          </p>
        )}

        {/* Login button */}
        <button
          id="login-google-btn"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="app-no-drag flex items-center justify-center gap-2.5 w-full px-[18px] py-[13px] rounded-full border border-border text-text-primary font-[Inter] text-[14px] font-semibold cursor-pointer transition-all duration-150 tracking-wide disabled:opacity-60 disabled:cursor-not-allowed"
          style={{
            background: 'linear-gradient(135deg, rgba(235,237,248,0.95) 0%, rgba(255,255,255,0.98) 100%)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 8px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.06)',
          }}
          onMouseEnter={(e) => {
            if (loading) return;
            e.currentTarget.style.background =
              'linear-gradient(135deg, rgba(215,220,244,0.95) 0%, rgba(235,240,255,0.98) 100%)';
            e.currentTarget.style.boxShadow =
              'inset 0 1px 0 rgba(255,255,255,0.9), 0 4px 16px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.08)';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }}
          onMouseLeave={(e) => {
            if (loading) return;
            e.currentTarget.style.background =
              'linear-gradient(135deg, rgba(235,237,248,0.95) 0%, rgba(255,255,255,0.98) 100%)';
            e.currentTarget.style.boxShadow =
              'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 8px rgba(0,0,0,0.08), 0 0 0 1px rgba(0,0,0,0.06)';
            e.currentTarget.style.transform = 'translateY(0)';
          }}
        >
          <GoogleIcon />
          {loading ? 'Opening Google Login...' : 'Login with Google'}
        </button>

        {/* Footer */}
        <p className="text-[10px] text-text-muted text-center m-0 opacity-70">
          By continuing, you agree to our Terms of Service
        </p>
      </div>
    </div>
  );
}

