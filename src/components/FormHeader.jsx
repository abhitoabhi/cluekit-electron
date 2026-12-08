import React, { useState, useRef, useEffect } from 'react';

// ─── Dashboard icon ───────────────────────────────────────────────────────────
function DashboardIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

// ─── External link icon ───────────────────────────────────────────────────────
function ExternalIcon() {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}

// ─── Reset icon ───────────────────────────────────────────────────────────────
function ResetIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 102.13-9.36L1 10" />
    </svg>
  );
}

// ─── Credit icon ─────────────────────────────────────────────────────────────
function CreditIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

// ─── Logout icon ─────────────────────────────────────────────────────────────
function LogoutIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

// ─── Checkout / Dashboard base URL ───────────────────────────────────────────
const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_URL || 'https://cluekit-backend.onrender.com';

// ─── Component ────────────────────────────────────────────────────────────────
export default function FormHeader({ user, credits = 0, onLogout, onBuyCredits }) {
  const [menuOpen, setMenuOpen]   = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const menuBtnRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(e) {
      if (!menuBtnRef.current?.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  function handleClose()    { window.copilot?.closeWindow?.(); }
  function handleMinimize() { window.copilot?.minimizeWindow?.(); }

  function handleDashboard() {
    if (onBuyCredits) onBuyCredits();
    else window.copilot?.openExternal?.(`${BACKEND_BASE_URL}/dashboard`);
    setMenuOpen(false);
  }

  function handleZoom(delta) {
    setZoomLevel((prev) => {
      const next = Math.min(2.0, Math.max(0.5, Math.round((prev + delta) * 10) / 10));
      window.copilot?.setZoomFactor?.(next);
      return next;
    });
  }

  function handleZoomReset() {
    setZoomLevel(1.0);
    window.copilot?.setZoomFactor?.(1.0);
  }

  // shared icon-button classes
  const iconBtn =
    'app-no-drag flex items-center justify-center w-6 h-6 rounded-[6px] border border-border bg-[rgba(0,0,0,0.04)] text-text-muted text-[11px] cursor-pointer transition-all duration-150 hover:bg-[rgba(0,0,0,0.09)] hover:text-text-primary leading-none';

  return (
    <div className="flex items-center gap-2 h-9 px-2.5 bg-[rgba(248,249,252,0.92)] border-b border-border rounded-t-lg app-drag flex-shrink-0 select-none">
      {/* ── Logo + Name ──────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <div className="w-[22px] h-[22px] rounded-[6px] bg-gradient-to-br from-[rgba(31,170,109,0.2)] to-[rgba(79,111,224,0.2)] border border-[rgba(79,111,224,0.25)] flex items-center justify-center flex-shrink-0 overflow-hidden">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="cGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1faa6d" />
                <stop offset="100%" stopColor="#4f6fe0" />
              </linearGradient>
            </defs>
            <text x="7" y="11" textAnchor="middle" fontSize="11" fontWeight="800"
              fontFamily="Inter, system-ui, sans-serif" fill="url(#cGrad)">C</text>
          </svg>
        </div>
        <span className="text-[12px] font-bold text-text-primary tracking-tight">ClueKit AI</span>
        <span className="text-[8px] font-bold text-answer bg-[rgba(79,111,224,0.1)] border border-[rgba(79,111,224,0.25)] rounded-[3px] px-1 py-px leading-[1.4] tracking-wide">
          AI
        </span>
      </div>

      {/* Spacer */}
      <div className="flex-1 app-drag" />

      {/* ── Window controls ───────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 app-no-drag">
        {/* Available Credits badge outside three dots */}
        {user && (
          <div
            id="header-credits-badge"
            title="Available Credits"
            className="app-no-drag flex items-center gap-1 px-2 py-0.5 rounded-full bg-[rgba(79,111,224,0.08)] border border-[rgba(79,111,224,0.2)] text-[11px] font-semibold text-text-primary select-none cursor-default"
          >
            <span className="text-[#4f6fe0] flex items-center"><CreditIcon /></span>
            <span>{credits}</span>
          </div>
        )}

        {/* ── Menu ⋮ + dropdown ─────────────────────────────────────────── */}
        <div className="relative" ref={menuBtnRef}>
          <button
            id="form-menu-btn"
            title="Menu"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
            className={`${iconBtn} ${menuOpen ? 'bg-[rgba(79,111,224,0.12)] text-answer border-[rgba(79,111,224,0.3)]' : ''}`}
          >
            ⋮
          </button>

          {/* ── Dropdown ─────────────────────────────────────────────────── */}
          {menuOpen && (
            <div
              className="fixed right-2 top-9 w-52 bg-white rounded-xl z-[9999] overflow-hidden"
              style={{ boxShadow: '0 8px 32px rgba(0,0,0,0.13), 0 2px 8px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.06)' }}
            >
              {user && (
                <>
                  {/* User Email Banner */}
                  {user.email && (
                    <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-100 flex flex-col gap-0.5 select-none">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-gray-400">Signed in as</span>
                      <span className="text-[12px] font-semibold text-gray-800 truncate" title={user.email}>
                        {user.email}
                      </span>
                    </div>
                  )}

                  {/* Buy Credits */}
                  <button
                    id="menu-buy-credits-btn"
                    onClick={() => {
                      if (onBuyCredits) onBuyCredits();
                      else window.copilot?.openExternal?.(`${BACKEND_BASE_URL}/credits`);
                      setMenuOpen(false);
                    }}
                    className="app-no-drag w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-gray-700 hover:bg-gray-50 transition-colors duration-100 border-none bg-transparent cursor-pointer"
                  >
                    <span className="text-[#4f6fe0]">
                      <CreditIcon />
                    </span>
                    <span className="flex-1">Buy Credits</span>
                    <span className="text-gray-300">
                      <ExternalIcon />
                    </span>
                  </button>

                  {/* Divider */}
                  <div className="h-px bg-gray-100 mx-3" />
                </>
              )}

              {/* Zoom */}
              <div className="flex items-center justify-between px-3.5 py-2.5">
                <span className="text-[13px] font-medium text-gray-700">Zoom</span>
                <div className="flex items-center gap-0.5">
                  {/* – */}
                  <button
                    onClick={() => handleZoom(-0.1)}
                    title="Zoom out"
                    aria-label="Zoom out"
                    disabled={zoomLevel <= 0.5}
                    className="app-no-drag flex items-center justify-center w-7 h-7 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed border-none bg-transparent cursor-pointer transition-colors duration-100 text-[16px] font-light leading-none"
                  >
                    −
                  </button>

                  {/* % label */}
                  <span className="text-[11px] font-semibold text-gray-500 w-9 text-center tabular-nums">
                    {Math.round(zoomLevel * 100)}%
                  </span>

                  {/* + */}
                  <button
                    onClick={() => handleZoom(0.1)}
                    title="Zoom in"
                    aria-label="Zoom in"
                    disabled={zoomLevel >= 2.0}
                    className="app-no-drag flex items-center justify-center w-7 h-7 rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-800 disabled:opacity-30 disabled:cursor-not-allowed border-none bg-transparent cursor-pointer transition-colors duration-100 text-[16px] font-light leading-none"
                  >
                    +
                  </button>

                  {/* Reset */}
                  <button
                    onClick={handleZoomReset}
                    title="Reset zoom"
                    aria-label="Reset zoom to 100%"
                    disabled={zoomLevel === 1.0}
                    className="app-no-drag flex items-center justify-center w-7 h-7 rounded-md text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed border-none bg-transparent cursor-pointer transition-colors duration-100"
                  >
                    <ResetIcon />
                  </button>
                </div>
              </div>

              {/* Logout button */}
              {user && onLogout && (
                <>
                  <div className="h-px bg-gray-100 mx-3" />
                  <button
                    id="menu-logout-btn"
                    onClick={() => {
                      onLogout();
                      setMenuOpen(false);
                    }}
                    className="app-no-drag w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-[13px] font-medium text-red-600 hover:bg-red-50 transition-colors duration-100 border-none bg-transparent cursor-pointer"
                  >
                    <span className="text-red-500">
                      <LogoutIcon />
                    </span>
                    <span className="flex-1">Logout</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Close */}
        <button
          id="form-close-btn"
          title="Close"
          aria-label="Close window"
          onClick={handleClose}
          className="app-no-drag flex items-center justify-center w-6 h-6 rounded-[6px] border border-[rgba(217,64,68,0.4)] bg-[rgba(217,64,68,0.12)] text-[#d94044] text-[11px] cursor-pointer transition-all duration-150 hover:bg-[rgba(217,64,68,0.22)] hover:text-[#b02e31] leading-none"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

