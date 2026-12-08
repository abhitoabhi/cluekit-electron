import { useEffect } from 'react';

/**
 * useCopilotIPC
 * Subscribes to all window.copilot event listeners.
 */
export function useCopilotIPC({
  onTranscriptFinal,
  onTranscriptInterim,
  onTranscriptionStatus,
  onTranscriptionError,
  onAnswerLoading,
  onAnswerChunk,
  onAnswerDone,
  onAnswerError,
  onCreditsUpdated,
  onTimerUpdate,
  onToggleClickThrough,
  onInterviewEnded,
}) {
  useEffect(() => {
    if (!window.copilot) {
      console.warn('[useCopilotIPC] window.copilot not available — are you outside Electron?');
      return;
    }

    const unsubs = [
      onTranscriptFinal     && window.copilot.onTranscriptFinal(onTranscriptFinal),
      onTranscriptInterim   && window.copilot.onTranscriptInterim(onTranscriptInterim),
      onTranscriptionStatus && window.copilot.onTranscriptionStatus(onTranscriptionStatus),
      onTranscriptionError  && window.copilot.onTranscriptionError(onTranscriptionError),
      onAnswerLoading       && window.copilot.onAnswerLoading(onAnswerLoading),
      onAnswerChunk         && window.copilot.onAnswerChunk(onAnswerChunk),
      onAnswerDone          && window.copilot.onAnswerDone(onAnswerDone),
      onAnswerError         && window.copilot.onAnswerError(onAnswerError),
      onCreditsUpdated      && window.copilot.onCreditsUpdated(onCreditsUpdated),
      onTimerUpdate         && window.copilot.onTimerUpdate(onTimerUpdate),
      onToggleClickThrough  && window.copilot.onToggleClickThrough(onToggleClickThrough),
      onInterviewEnded      && window.copilot.onInterviewEnded(onInterviewEnded),
    ].filter(Boolean);

    return () => {
      unsubs.forEach((unsub) => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, [
    onTranscriptFinal,
    onTranscriptInterim,
    onTranscriptionStatus,
    onTranscriptionError,
    onAnswerLoading,
    onAnswerChunk,
    onAnswerDone,
    onAnswerError,
    onCreditsUpdated,
    onTimerUpdate,
    onToggleClickThrough,
    onInterviewEnded,
  ]);
}
