import React from 'react';

// ─── Component ───────────────────────────────────────────────────────────────
export default function TitleBar({ isLive, statusLabel, clickThrough, onClickThrough }) {
  return (
    <div className="flex items-center gap-1.5 px-2 h-7 bg-[rgba(248,249,252,0.9)] border-b border-border rounded-t-lg app-drag select-none flex-shrink-0">
      {/* Status dot */}
      <span
        className={[
          'w-[7px] h-[7px] rounded-full flex-shrink-0 transition-all duration-300',
          isLive
            ? 'bg-live animate-pulse'
            : 'bg-idle',
        ].join(' ')}
      />

      {/* Status label */}
      <span
        className={[
          'text-sm font-medium tracking-wide transition-colors duration-300',
          isLive ? 'text-live' : 'text-text-muted',
        ].join(' ')}
      >
        {statusLabel}
      </span>

      {/* Spacer */}
      <div className="flex-1 app-drag" />

      {/* Click-through toggle */}
      <button
        id="click-through-btn"
        onClick={onClickThrough}
        title={`Click-through: ${clickThrough ? 'ON' : 'OFF'} (Ctrl+Shift+X)`}
        aria-label="Toggle click-through mode"
        aria-pressed={clickThrough}
        className={[
          'app-no-drag bg-transparent border-none cursor-pointer text-[14px] leading-none px-1 py-0.5 rounded-sm transition-all duration-150 opacity-80',
          'hover:bg-bg-hover hover:opacity-100',
          'focus-visible:outline focus-visible:outline-1 focus-visible:outline-btn-answer-border focus-visible:outline-offset-1',
          clickThrough ? 'text-live' : 'text-text-muted',
        ].join(' ')}
      >
        {clickThrough ? '⧉' : '⊡'}
      </button>
    </div>
  );
}
