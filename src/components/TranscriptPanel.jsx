import React, { useRef, useEffect } from 'react';

// ─── Component ───────────────────────────────────────────────────────────────
export default function TranscriptPanel({ finalLines, interimText, collapsed, onToggle }) {
  const scrollRef = useRef(null);

  // Auto-scroll to bottom when new lines arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [finalLines, interimText]);

  return (
    <>
      {/* Toggle header */}
      <button
        id="transcript-toggle"
        onClick={onToggle}
        title="Toggle transcript (Ctrl+Shift+T)"
        aria-expanded={!collapsed}
        aria-controls="transcript-panel"
        className="flex items-center justify-between w-full px-2 py-1 bg-transparent border-none border-b border-border cursor-pointer font-[Inter] text-xs font-medium text-text-muted tracking-[0.04em] uppercase text-left transition-all duration-150 flex-shrink-0 hover:bg-bg-hover hover:text-text-secondary focus-visible:outline focus-visible:outline-1 focus-visible:outline-btn-answer-border focus-visible:-outline-offset-1"
      >
        Transcript
        <span
          className={[
            'text-[9px] opacity-60 transition-transform duration-200',
            collapsed ? '-rotate-90' : 'rotate-0',
          ].join(' ')}
        >
          ▾
        </span>
      </button>

      {/* Collapsible panel */}
      <div
        id="transcript-panel"
        className={[
          'flex flex-col overflow-hidden transition-all duration-200 flex-shrink-0',
          collapsed
            ? 'max-h-0 opacity-0'
            : 'max-h-[120px] opacity-100 border-b border-border',
        ].join(' ')}
      >
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-2 py-1.5 flex flex-col gap-0.5 scrollbar-thin-white"
        >
          {finalLines.length === 0 && !interimText ? (
            <div className="text-sm text-text-muted italic">
              Listening will appear here…
            </div>
          ) : (
            <>
              {finalLines.map((line, i) => (
                <div
                  key={i}
                  className="text-md text-text-secondary leading-relaxed animate-fade-in-line break-words"
                >
                  {line}
                </div>
              ))}
              {interimText && (
                <div className="text-md text-text-interim leading-relaxed italic break-words">
                  {interimText}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
