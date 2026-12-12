const { contextBridge, ipcRenderer, webFrame } = require('electron');

function listen(channel, cb) {
  const handler = (_e, ...args) => cb(...args);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('copilot', {
  // audio / transcription
  startTranscription: (context) => ipcRenderer.send('start-transcription', context),
  stopTranscription: () => ipcRenderer.send('stop-transcription'),
  endAndQuit: () => ipcRenderer.send('end-and-quit'),
  clearTranscript: () => ipcRenderer.send('clear-transcript'),
  sendAudioChunk: (chunk) => ipcRenderer.send('audio-chunk', chunk),

  onTranscriptFinal: (cb) => listen('transcript-final', cb),
  onTranscriptInterim: (cb) => listen('transcript-interim', cb),
  onTranscriptionStatus: (cb) => listen('transcription-status', cb),
  onTranscriptionError: (cb) => listen('transcription-error', cb),

  // answers
  triggerAnswer: (question) => ipcRenderer.send('trigger-answer', question),
  triggerScreenshot: () => ipcRenderer.send('trigger-screenshot'),
  onAnswerLoading: (cb) => listen('answer-loading', cb),
  onAnswerChunk: (cb) => listen('answer-chunk', cb),
  onAnswerDone: (cb) => listen('answer-done', cb),
  onAnswerError: (cb) => listen('answer-error', cb),

  // live timer, credits & session end from backend
  onCreditsUpdated: (cb) => listen('credits-updated', cb),
  onTimerUpdate: (cb) => listen('timer-update', cb),
  onInterviewEnded: (cb) => listen('interview-ended', cb),

  // window controls
  setClickThrough: (ignore) => ipcRenderer.send('set-click-through', ignore),
  setOpacity: (opacity) => ipcRenderer.send('set-opacity', opacity),
  onToggleClickThrough: (cb) => listen('toggle-click-through', cb),
  resizeWindow: (w, h) => ipcRenderer.send('resize-window', w, h),
  closeWindow: () => ipcRenderer.send('close-window'),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  openExternal: (url) => ipcRenderer.send('open-external', url),

  // auth & session
  onAuthCallback: (cb) => listen('auth-callback', cb),
  setSessionToken: (token) => ipcRenderer.send('set-session-token', token),

  // auto-update
  onUpdateAvailable: (cb) => listen('update-available-info', cb),
  installUpdate: () => ipcRenderer.send('install-update'),

  // zoom (webFrame operates in the renderer process — no round-trip needed)
  setZoomFactor: (f) => webFrame.setZoomFactor(f),
  getZoomFactor: () => webFrame.zoomFactor,
});
