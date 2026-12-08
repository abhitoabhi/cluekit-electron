import React, { useRef, useEffect } from 'react';

// ─── Component ───────────────────────────────────────────────────────────────
export default function AnswerPanel({ answerText, isLoading, isDone, error }) {
  const scrollRef = useRef(null);
  const isStreaming = !isLoading && !isDone && answerText.length > 0;

  // Auto-scroll as tokens stream in
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [answerText]);

  const renderContent = () => {
    if (error) {
      return (
        <p className="text-md text-error m-0 leading-relaxed">⚠ {error}</p>
      );
    }
    if (isLoading) return null; // thinking dots shown in scroll area
    if (!answerText) {
      return (
        <p className="text-md text-text-muted italic m-0 leading-relaxed">
          Start listening, then press ✦ Answer…
        </p>
      );
    }
    return (
      <p
        className={[
          'text-lg font-normal leading-[1.65] text-answer tracking-wide break-words m-0',
          isStreaming ? 'streaming-cursor' : '',
        ].join(' ')}
      >
        {answerText}
      </p>
    );
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-1.5 px-2 py-1 border-b border-border flex-shrink-0">
        <span className="text-xs font-semibold text-answer tracking-[0.06em] uppercase opacity-75">
          Suggested Answer
        </span>
        {isLoading && (
          <div className="flex items-center gap-[3px] px-0.5" aria-label="Generating answer…">
            <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe" />
            <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe [animation-delay:0.2s]" />
            <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe [animation-delay:0.4s]" />
          </div>
        )}
      </div>

      {/* Scroll area */}
      <div
        id="answer-scroll"
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-2 py-2 scrollbar-thin"
      >
        {isLoading ? (
          <p className="text-md text-text-muted italic m-0 leading-relaxed flex items-center gap-2">
            <span className="flex items-center gap-[3px]">
              <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe" />
              <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe [animation-delay:0.2s]" />
              <span className="inline-block w-[5px] h-[5px] rounded-full bg-answer animate-breathe [animation-delay:0.4s]" />
            </span>
            Thinking…
          </p>
        ) : renderContent()}
      </div>

      {/* Status bar */}
      <div className="px-2 py-[3px] text-xs text-text-muted border-t border-border flex-shrink-0 min-h-[18px]">
        {isDone && !error && answerText && '✓ Done'}
        {isStreaming && 'Streaming…'}
        {isLoading && ''}
      </div>
    </div>
  );
}
