import React from 'react';

// ─── Shared button base classes ────────────────────────────────────────────────
const btnBase =
  'inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-sm border font-[Inter] text-sm font-medium cursor-pointer transition-all duration-150 whitespace-nowrap tracking-wide disabled:opacity-30 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-1 focus-visible:outline-btn-answer-border focus-visible:outline-offset-0.5';

// ─── Component ───────────────────────────────────────────────────────────────
export default function Controls({
  isListening,
  isAnswerLoading,
  testMode,
  onStart,
  onStop,
  onAnswer,
  onTestModeChange,
}) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1.5 border-b border-border flex-shrink-0">
      {/* Start */}
      <button
        id="start-btn"
        disabled={isListening}
        onClick={onStart}
        title="Start listening (Ctrl+Shift+L)"
        aria-label="Start listening"
        className={`${btnBase} bg-btn-primary border-btn-primary-border text-live hover:enabled:bg-btn-primary-hover`}
      >
        ▶ Listen
      </button>

      {/* Stop */}
      <button
        id="stop-btn"
        disabled={!isListening}
        onClick={onStop}
        title="Stop listening (Ctrl+Shift+S)"
        aria-label="Stop listening"
        className={`${btnBase} bg-btn-danger border-btn-danger-border text-error hover:enabled:bg-btn-danger-hover`}
      >
        ■ Stop
      </button>

      {/* Answer */}
      <button
        id="answer-btn"
        disabled={isAnswerLoading}
        onClick={onAnswer}
        title="Get AI answer (Ctrl+Shift+Enter)"
        aria-label="Get answer"
        className={`${btnBase} flex-1 bg-btn-answer border-btn-answer-border text-answer hover:enabled:bg-btn-answer-hover`}
      >
        {isAnswerLoading ? '⋯ Thinking' : '✦ Answer'}
      </button>

      {/* Mic toggle */}
      <label
        htmlFor="test-mode-cb"
        className="flex items-center gap-1 text-xs text-text-muted cursor-pointer select-none whitespace-nowrap ml-auto"
      >
        <input
          id="test-mode-cb"
          type="checkbox"
          checked={testMode}
          onChange={(e) => onTestModeChange(e.target.checked)}
          disabled={isListening}
          className="w-[11px] h-[11px] accent-live cursor-pointer"
        />
        Mic
      </label>
    </div>
  );
}
