import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useCopilotIPC } from '../hooks/useCopilotIPC';
import { useAudio } from '../hooks/useAudio';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

// ─── Colour tokens ────────────────────────────────────────────────────────────
const C = {
  bar:     'rgba(20,21,27,0.92)',
  barBdr:  'rgba(255,255,255,0.07)',
  pill:    'rgba(46,48,60,0.90)',
  pillHov: 'rgba(62,64,80,0.90)',
  text:    'rgba(240,242,250,0.95)',
  dim:     'rgba(180,185,208,0.60)',
  card:    'rgba(17,18,24,0.97)',
  cardBdr: 'rgba(255,255,255,0.07)',
  codeBg:  'rgba(50,55,75,0.80)',
  codeFg:  'rgba(200,210,240,0.85)',
  green:   '#22c55e',
  red:     '#b91c1c',
  copy:    'rgba(160,168,196,0.50)',
};

// ─── Small icons ──────────────────────────────────────────────────────────────
const MicIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
  </svg>
);
const MonitorIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
  </svg>
);
const CopyIcon = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
  </svg>
);
const ChevronDown = () => (
  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>
);
const CollapseIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
);
const ExpandIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
);

// ─── Waveform ─────────────────────────────────────────────────────────────────
const BARS = [5, 11, 7, 14, 9, 6, 13, 8, 11, 5];
function Waveform({ active }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'2px', height:'18px', flexShrink:0 }}>
      {BARS.map((h, i) => (
        <div key={i} style={{
          width: '2.5px', borderRadius: '2px',
          height: active ? `${h}px` : '3px',
          background: active ? C.green : 'rgba(120,128,155,0.4)',
          animation: active ? `wave 0.9s ease-in-out ${i * 0.07}s infinite alternate` : 'none',
          transition: 'background 0.3s',
        }}/>
      ))}
    </div>
  );
}

// ─── Copy button ──────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <button onClick={copy} title="Copy" style={{
      background:'none', border:'none', cursor:'pointer',
      color: copied ? C.green : C.copy,
      padding:'0 2px', flexShrink:0, lineHeight:1,
      transition:'color 0.15s',
    }}>
      <CopyIcon size={13}/>
    </button>
  );
}

function AnswerContent({ text }) {
  if (!text) return null;
  return (
    <div style={{ fontSize: '13px', lineHeight: '1.7', color: C.text }}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Fenced code blocks
          code({ node, inline, className, children, ...props }) {
            const match = /language-(\w+)/.exec(className || '');
            const codeStr = String(children).replace(/\n$/, '');
            if (!inline && match) {
              return (
                <div style={{ margin: '8px 0', borderRadius: '8px', overflow: 'hidden', fontSize: '12px' }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', background:'rgba(40,44,52,0.95)', padding:'5px 12px', borderBottom:'1px solid rgba(255,255,255,0.08)' }}>
                    <span style={{ color:'rgba(150,158,180,0.7)', fontSize:'11px', fontFamily:'monospace' }}>{match[1]}</span>
                    <CopyBtn text={codeStr}/>
                  </div>
                  <SyntaxHighlighter
                    style={oneDark}
                    language={match[1]}
                    PreTag="div"
                    customStyle={{ margin:0, borderRadius:'0 0 8px 8px', fontSize:'12px', padding:'12px' }}
                    {...props}
                  >
                    {codeStr}
                  </SyntaxHighlighter>
                </div>
              );
            }
            // Inline code
            return (
              <code style={{ background: C.codeBg, color: C.codeFg, padding:'1px 5px', borderRadius:'4px', fontSize:'12px', fontFamily:'monospace' }} {...props}>
                {children}
              </code>
            );
          },
          // Paragraphs
          p: ({ children }) => (
            <p style={{ margin:'4px 0 8px', color: C.text, fontSize:'13px', lineHeight:'1.7' }}>{children}</p>
          ),
          // Unordered list
          ul: ({ children }) => (
            <ul style={{ margin:'4px 0 8px', paddingLeft:'20px', color: C.text }}>{children}</ul>
          ),
          // Ordered list
          ol: ({ children }) => (
            <ol style={{ margin:'4px 0 8px', paddingLeft:'20px', color: C.text }}>{children}</ol>
          ),
          // List item
          li: ({ children }) => (
            <li style={{ margin:'2px 0', fontSize:'13px', lineHeight:'1.65', color: C.text }}>{children}</li>
          ),
          // Bold
          strong: ({ children }) => (
            <strong style={{ color:'rgba(240,242,250,1)', fontWeight:'600' }}>{children}</strong>
          ),
          // Italic
          em: ({ children }) => (
            <em style={{ color:'rgba(210,218,240,0.9)' }}>{children}</em>
          ),
          // Headings
          h1: ({ children }) => <h1 style={{ color: C.text, fontSize:'15px', fontWeight:'700', margin:'10px 0 4px', borderBottom:`1px solid ${C.barBdr}`, paddingBottom:'4px' }}>{children}</h1>,
          h2: ({ children }) => <h2 style={{ color: C.text, fontSize:'14px', fontWeight:'600', margin:'8px 0 4px' }}>{children}</h2>,
          h3: ({ children }) => <h3 style={{ color: C.text, fontSize:'13px', fontWeight:'600', margin:'6px 0 3px' }}>{children}</h3>,
          // Blockquote
          blockquote: ({ children }) => (
            <blockquote style={{ borderLeft:'3px solid rgba(79,111,224,0.6)', paddingLeft:'10px', margin:'6px 0', color:'rgba(200,208,230,0.8)', fontStyle:'italic' }}>{children}</blockquote>
          ),
          // Horizontal rule
          hr: () => <hr style={{ border:'none', borderTop:`1px solid ${C.barBdr}`, margin:'10px 0' }}/>,
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

// ─── Thinking dots ────────────────────────────────────────────────────────────
function ThinkingDots() {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:'5px', padding:'6px 0' }}>
      {[0,1,2].map(i => (
        <div key={i} style={{
          width:'7px', height:'7px', borderRadius:'50%',
          background:'rgba(79,111,224,0.7)',
          animation:`breathe 1s ease-in-out ${i*0.18}s infinite`,
        }}/>
      ))}
      <span style={{ color:'rgba(140,148,175,0.7)', fontSize:'13px', marginLeft:'6px' }}>
        Thinking…
      </span>
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtElapsed(s) {
  return `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;
}
function fmtTime(d) {
  return d.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
}

// ─── Shared pill button style ─────────────────────────────────────────────────
const pillBtn = (extra = {}) => ({
  background: C.pill,
  border: 'none',
  borderRadius: '8px',
  color: C.text,
  fontSize: '12px',
  fontWeight: '500',
  padding: '5px 11px',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '5px',
  whiteSpace: 'nowrap',
  fontFamily: 'Inter, system-ui, sans-serif',
  WebkitAppRegion: 'no-drag',
  lineHeight: '1.5',
  transition: 'background 0.15s',
  flexShrink: 0,
  ...extra,
});

const iconBtn = (extra = {}) => ({
  background: 'none',
  border: 'none',
  color: C.dim,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '4px',
  borderRadius: '6px',
  WebkitAppRegion: 'no-drag',
  transition: 'color 0.15s, background 0.15s',
  flexShrink: 0,
  ...extra,
});

const BAR = {
  background: C.bar,
  backdropFilter: 'blur(18px)',
  WebkitBackdropFilter: 'blur(18px)',
  borderBottom: `1px solid ${C.barBdr}`,
  flexShrink: 0,
};

// ─── RecorderPage ─────────────────────────────────────────────────────────────
export default function RecorderPage({ user, credits = 0, setCredits, interviewContext = null, onStop, onLogout, onBuyCredits }) {
  const [isListening, setIsListening]     = useState(false);
  const [connecting, setConnecting]        = useState(false);   // between click and 'connected'
  const [testMode, setTestMode]            = useState(false);   // false = system audio (interviewer), true = mic (dev)
  const [errMsg, setErrMsg]               = useState('');       // last error to show in status bar
  const [clickThrough, setClickThrough]   = useState(false);
  const [opacity, setOpacity]             = useState(1);
  const [menuOpen, setMenuOpen]           = useState(false);
  const [finalLines, setFinalLines]       = useState([]);
  const [interimText, setInterimText]     = useState('');
  const [answerLoading, setAnswerLoading] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [qaHistory, setQaHistory]             = useState([]);
  const [histIdx, setHistIdx]                 = useState(-1);
  const [elapsed, setElapsed]                 = useState(0);

  // Chat input toggle state
  const [showChatInput, setShowChatInput]     = useState(false);
  const [chatInputText, setChatInputText]     = useState('');

  const streamRef   = useRef('');
  const pendingQRef = useRef('');
  const qaRef       = useRef([]);
  const nextIdxRef  = useRef(-1);
  const cardRef     = useRef(null);
  const menuBtnRef  = useRef(null);
  const ignoreTranscriptUntilRef = useRef(0);
  const sessionActiveRef = useRef(false);
  const micWantedRef = useRef(false);
  const initialCreditsRef = useRef(credits);

  // Close menu on click outside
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

  // Timer
  useEffect(() => {
    const id = setInterval(() => setElapsed(s => s+1), 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-scroll answer card
  useEffect(() => {
    if (cardRef.current) cardRef.current.scrollTop = cardRef.current.scrollHeight;
  }, [currentAnswer, answerLoading]);

  // Audio
  const { startAudio, stopAudio } = useAudio({ testMode });

  // Window resize
  const hasContent = answerLoading || currentAnswer.length > 0 || qaHistory.length > 0;
  useEffect(() => {
    // When menu is open upward we need extra top space; otherwise use normal heights
    const baseHeight = hasContent ? 560 : (showChatInput ? 130 : 90);
    const height = menuOpen ? Math.max(baseHeight, 260) : baseHeight;
    window.copilot?.resizeWindow(960, height);
  }, [hasContent, showChatInput, menuOpen]);

  // ── IPC ──────────────────────────────────────────────────────────────────────
  const onFinal = useCallback(text => {
    if (Date.now() < ignoreTranscriptUntilRef.current) return;
    // Deduplicate: skip if the same text just arrived as the last final line
    setFinalLines(p => {
      if (p.length > 0 && p[p.length - 1] === text) return p;
      return [...p.slice(-39), text];
    });
    setInterimText('');
  }, []);
  const onInterim = useCallback(text => {
    if (Date.now() < ignoreTranscriptUntilRef.current) return;
    setInterimText(text);
  }, []);
  const onStatus  = useCallback(s => {
    if (s === 'connected') {
      sessionActiveRef.current = true;
      setConnecting(false);
      setErrMsg('');
      if (micWantedRef.current) {
        setIsListening(true);
      }
    }
    if (s === 'disconnected') {
      sessionActiveRef.current = false;
      micWantedRef.current = false;
      setIsListening(false);
      setConnecting(false);
    }
  }, []);
  const onError = useCallback(msg => {
    sessionActiveRef.current = false;
    micWantedRef.current = false;
    setIsListening(false);
    setConnecting(false);
    setErrMsg(msg || 'Connection failed');
  }, []);

  const onAnswerLoading = useCallback((q) => {
    streamRef.current = '';
    lastChunkRef.current = '';
    if (q) {
      pendingQRef.current = q;
    }
    setCurrentAnswer('');
    setCurrentQuestion(pendingQRef.current);
    setAnswerLoading(true);
  }, []);

  const lastChunkRef = useRef('');
  const onAnswerChunk = useCallback(chunk => {
    setAnswerLoading(false);
    // Deduplicate: skip if the backend/LLM sent the exact same chunk consecutively
    if (chunk === lastChunkRef.current && chunk.length > 20) return;
    lastChunkRef.current = chunk;
    streamRef.current += chunk;
    setCurrentAnswer(streamRef.current);
  }, []);

  const onAnswerDone = useCallback(() => {
    setAnswerLoading(false);
    const entry = {
      id: Date.now(),
      question: pendingQRef.current,
      answer: streamRef.current,
      ts: new Date(),
    };
    const next = [...qaRef.current, entry];
    qaRef.current    = next;
    nextIdxRef.current = next.length - 1;
    setQaHistory(next);
    setCurrentQuestion('');
    streamRef.current = '';
    // Reset transcript for the next question
    setFinalLines([]);
    setInterimText('');
    window.copilot?.clearTranscript?.();
  }, []);

  const onAnswerError = useCallback(err => {
    setAnswerLoading(false);
    setCurrentAnswer(`⚠ ${err}`);
    streamRef.current = '';
  }, []);

  const onClickThrough = useCallback(() => {
    setClickThrough(p => { const n=!p; window.copilot?.setClickThrough(n); return n; });
  }, []);

  // Sync histIdx when history grows
  useEffect(() => {
    if (nextIdxRef.current >= 0) {
      setHistIdx(nextIdxRef.current);
      nextIdxRef.current = -1;
      setCurrentAnswer('');
    }
  }, [qaHistory]);

  const onTimer = useCallback(data => {
    if (data && typeof data.elapsed_seconds === 'number') {
      setElapsed(data.elapsed_seconds);
    }
  }, []);

  // Called when backend confirms interview ended (credits deducted)
  const onInterviewEnded = useCallback(data => {
    console.log('[RecorderPage] Interview ended, credits deducted:', data);
    if (data && typeof data.remaining_minutes === 'number' && setCredits) {
      setCredits(data.remaining_minutes);
    }
    // Navigate back to setup page
    if (onStop) onStop();
  }, [setCredits, onStop]);

  // Real-time credits update from backend
  const onCreditsUpdated = useCallback(data => {
    if (data && typeof data.remaining_minutes === 'number' && setCredits) {
      setCredits(data.remaining_minutes);
    }
  }, [setCredits]);

  useCopilotIPC({
    onTranscriptFinal:     onFinal,
    onTranscriptInterim:   onInterim,
    onTranscriptionStatus: onStatus,
    onTranscriptionError:  onError,
    onAnswerLoading,
    onAnswerChunk,
    onAnswerDone,
    onAnswerError,
    onTimerUpdate:         onTimer,
    onToggleClickThrough:  onClickThrough,
    onInterviewEnded,
    onCreditsUpdated,
  });

  // Pre-connect backend WebSocket + Deepgram as soon as RecorderPage opens
  useEffect(() => {
    window.copilot?.startTranscription(interviewContext);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Actions ───────────────────────────────────────────────────────────────────
  const handleStart = useCallback(async () => {
    setErrMsg('');
    micWantedRef.current = true;
    setConnecting(!sessionActiveRef.current);
    try {
      await startAudio();
      if (sessionActiveRef.current) {
        // Already pre-connected: start listening immediately
        setIsListening(true);
        setConnecting(false);
      } else {
        // Ensure connection is initiated/retried if not yet active
        window.copilot?.startTranscription(interviewContext);
      }
    } catch (err) {
      console.error('[handleStart]', err);
      micWantedRef.current = false;
      setConnecting(false);
      setErrMsg(err?.message || 'Could not access audio');
    }
  }, [startAudio, interviewContext]);

  // End interview: hide window immediately, deduct credits in background, and quit app
  const handleEndInterview = useCallback(() => {
    micWantedRef.current = false;
    stopAudio();
    sessionActiveRef.current = false;
    setOpacity(1);
    setIsListening(false);
    setConnecting(false);
    setInterimText('');
    if (window.copilot?.endAndQuit) {
      window.copilot.endAndQuit();
    } else {
      window.copilot?.setOpacity?.(1);
      window.copilot?.stopTranscription();
      if (onStop) onStop();
    }
  }, [stopAudio, onStop]);

  // Switch audio source (System Audio <-> Mic) without ending the active interview session
  const handleToggleAudioSource = useCallback(async () => {
    const nextMode = !testMode;
    setTestMode(nextMode);
    setErrMsg('');
    if (isListening) {
      stopAudio();
      try {
        await startAudio(nextMode);
      } catch (err) {
        console.error('[handleToggleAudioSource]', err);
        setErrMsg(err?.message || `Could not switch to ${nextMode ? 'Mic' : 'System Audio'}`);
      }
    }
  }, [testMode, isListening, stopAudio, startAudio]);

  // Pause/mute local audio capture without ending the interview session
  const handleStop = useCallback(() => {
    micWantedRef.current = false;
    stopAudio();
    setIsListening(false);
    setConnecting(false);
    setInterimText('');
  }, [stopAudio]);

  const handleAnswer = useCallback(() => {
    let q = '';
    if (showChatInput && chatInputText.trim()) {
      q = chatInputText.trim();
      setChatInputText('');
    } else {
      const allParts = [...finalLines, interimText.trim()].filter(Boolean);
      q = allParts.join(' ').trim();
    }

    if (!q) {
      setErrMsg('No new question detected. Speak, wait for interviewer, or type in Chat.');
      return;
    }

    setErrMsg('');
    pendingQRef.current = q;
    // Optimistically flip to live view immediately (before IPC round-trip)
    setCurrentQuestion(q);
    setCurrentAnswer('');
    setAnswerLoading(true);
    // Suppress trailing in-flight audio chunks of this question
    ignoreTranscriptUntilRef.current = Date.now() + 1200;
    // Clear transcript so next question starts fresh
    setFinalLines([]);
    setInterimText('');
    window.copilot?.clearTranscript?.();
    window.copilot?.triggerAnswer(q);
  }, [showChatInput, chatInputText, finalLines, interimText]);

  const handleScreenshot = useCallback(() => {
    const q = '📸 Screen Capture Analysis';
    streamRef.current = '';
    lastChunkRef.current = '';
    pendingQRef.current = q;
    setCurrentQuestion(q);
    setCurrentAnswer('');
    setAnswerLoading(true);
    ignoreTranscriptUntilRef.current = Date.now() + 1200;
    setFinalLines([]);
    setInterimText('');
    window.copilot?.clearTranscript?.();
    window.copilot?.triggerScreenshot();
  }, []);

  const handleClearTranscript = useCallback(() => {
    setFinalLines([]);
    setInterimText('');
    window.copilot?.clearTranscript?.();
  }, []);

  const handleClearHistory = useCallback(() => {
    setQaHistory([]); qaRef.current = []; setHistIdx(-1);
    setCurrentAnswer(''); setCurrentQuestion(''); streamRef.current = '';
  }, []);

  const handlePrev = useCallback(() => setHistIdx(i => Math.max(0, i-1)), []);
  const handleNext = useCallback(() => setHistIdx(i => Math.min(qaHistory.length-1, i+1)), [qaHistory.length]);

  // Keyboard shortcuts
  useEffect(() => {
    function kd(e) {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleAnswer(); }
      if (e.key.toLowerCase() === 'm' && !e.shiftKey) {
        e.preventDefault();
        if (isListening || connecting) handleStop();
        else handleStart();
      }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); handlePrev(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); handleNext(); }
    }
    window.addEventListener('keydown', kd);
    return () => window.removeEventListener('keydown', kd);
  }, [handleAnswer, handlePrev, handleNext, isListening, connecting, handleStart, handleStop]);

  // Sync displayed credits every minute in real time (and keep in sync with backend pings)
  const displayedCredits = Math.min(
    credits,
    Math.max(0, initialCreditsRef.current - Math.floor(elapsed / 60))
  );

  // ── Display state ────────────────────────────────────────────────────────────
  const transcriptText  = [...finalLines, interimText.trim()].filter(Boolean).join(' ');
  const isStreaming     = !answerLoading && currentAnswer.length > 0;
  const showLive        = answerLoading || isStreaming;
  const showHist        = !showLive && qaHistory.length > 0 && histIdx >= 0;
  const displayEntry    = showHist ? qaHistory[histIdx] : null;
  const showNav         = qaHistory.length > 0 && !showLive;
  const displayQuestion = showLive ? (currentQuestion || pendingQRef.current || '…') : displayEntry?.question;
  const displayAnswer   = showLive ? currentAnswer : (displayEntry?.answer ?? '');

  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <div style={{ display:'flex', flexDirection:'column', width:'100%', height:'100%', fontFamily:'Inter, system-ui, sans-serif', background:'transparent' }}>

      {/* ══ ROW 1 — Action toolbar (responsive wrap when resized narrow) ════════ */}
      <div className="app-drag" style={{ ...BAR, minHeight:'44px', display:'flex', alignItems:'center', flexWrap:'wrap', rowGap:'6px', columnGap:'6px', padding:'6px 12px', borderRadius:'12px 12px 0 0', position:'relative', zIndex:100 }}>

        {/* Left brand label */}
        <div style={{ display:'flex', alignItems:'center', gap:'6px', flexShrink:0, userSelect:'none' }}>
          <span style={{
            width:'7px', height:'7px', borderRadius:'50%',
            background: isListening ? C.green : '#818cf8',
            boxShadow: isListening ? '0 0 8px rgba(34,197,94,0.65)' : '0 0 8px rgba(129,140,248,0.55)',
          }}/>
          <span style={{ fontSize:'13px', fontWeight:'700', letterSpacing:'-0.01em', color:'rgba(240,242,250,0.95)' }}>
            ClueKit
          </span>
        </div>

        {/* Left drag spacer to center main controls */}
        <div style={{ flex:'1 1 8px' }} className="app-drag"/>

        {/* Centered primary controls */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', flexWrap:'wrap', gap:'6px', flexShrink:1, minWidth:0 }}>
          {/* Mic selector */}
          <button
            onClick={isListening || connecting ? handleStop : handleStart}
            style={pillBtn({
              background: isListening
                ? 'rgba(34,197,94,0.20)'
                : connecting
                ? 'rgba(234,179,8,0.18)'
                : C.pill,
              color: isListening ? C.green : connecting ? '#eab308' : C.text,
              border: isListening
                ? '1px solid rgba(34,197,94,0.4)'
                : connecting
                ? '1px solid rgba(234,179,8,0.35)'
                : 'none',
            })}
            title={isListening ? 'Pause listening (Ctrl+M)' : connecting ? 'Connecting…' : 'Start listening (Ctrl+M)'}
            className="app-no-drag"
          >
            <MicIcon/>
            {isListening ? 'Listening' : connecting ? '…' : 'Mic'}
            <span style={{ fontSize:'10px', color: isListening ? 'rgba(134,239,172,0.85)' : C.dim }}>Ctrl M</span>
          </button>

          {/* System Audio (Interviewer) / Mic (Dev) toggle */}
          <button
            onClick={handleToggleAudioSource}
            style={pillBtn({
              padding: '5px 8px',
              fontSize: '10px',
              background: testMode ? 'rgba(234,179,8,0.16)' : C.pill,
              color: testMode ? '#fde047' : C.text,
              border: testMode ? '1px solid rgba(234,179,8,0.35)' : 'none',
            })}
            className="app-no-drag"
            title={testMode ? 'Dev Mode: Listening to YOUR Mic — click to switch to Interviewer (System Audio)' : 'Listening to Interviewer (System Audio) — click to switch to Your Mic (Dev)'}
          >
            {testMode ? '🎙 Mic (Dev)' : '🖥 Interviewer'}
          </button>

          {/* Separator */}
          <div style={{ width:'1px', height:'18px', background:'rgba(255,255,255,0.1)', flexShrink:0 }}/>

          {/* Answer */}
          <button onClick={handleAnswer} disabled={answerLoading} style={pillBtn({ opacity: answerLoading ? 0.5 : 1 })} className="app-no-drag" title="Get AI answer (Ctrl+Enter)">
            Answer
            <span style={{ fontSize:'10px', color: C.dim }}>Ctrl↵</span>
          </button>

          {/* Screenshot */}
          <button onClick={handleScreenshot} disabled={answerLoading} style={pillBtn({ opacity: answerLoading ? 0.5 : 1 })} className="app-no-drag" title="Analyze screenshot (Ctrl+Shift+Enter)">
            Screenshot
            <span style={{ fontSize:'10px', color: C.dim }}>Ctrl⇧↵</span>
          </button>

          {/* Chat */}
          <button onClick={() => setShowChatInput(p => !p)} style={pillBtn({ background: showChatInput ? 'rgba(79,111,224,0.3)' : C.pill, border: showChatInput ? '1px solid rgba(79,111,224,0.5)' : 'none' })} className="app-no-drag" title="Toggle chat input box">
            Chat
            <span style={{ fontSize:'10px', color: C.dim }}>Text</span>
          </button>
        </div>

        {/* Right drag spacer */}
        <div style={{ flex:1 }} className="app-drag"/>

        {/* Opacity slider */}
        <div
          className="app-no-drag"
          title={`Window opacity: ${Math.round(opacity * 100)}%`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '10px',
            padding: '3px 7px',
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: '10px', color: C.dim, userSelect: 'none' }}>👁</span>
          <input
            type="range"
            min={0.25}
            max={1}
            step={0.05}
            value={opacity}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setOpacity(val);
              window.copilot?.setOpacity?.(val);
            }}
            style={{
              width: '56px',
              accentColor: '#818cf8',
              cursor: 'pointer',
              height: '4px',
            }}
          />
        </div>

        {/* Credits badge outside of three dots */}
        <div
          id="recorder-credits-badge"
          title="Available Credits"
          className="app-no-drag"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            background: 'rgba(79,111,224,0.15)',
            border: '1px solid rgba(79,111,224,0.3)',
            borderRadius: '12px',
            padding: '3px 8px',
            color: '#fff',
            fontSize: '11px',
            fontWeight: '600',
            flexShrink: 0,
            cursor: 'default',
            userSelect: 'none',
          }}
        >
          <span style={{ color: '#818cf8', fontSize: '11px' }}>⚡</span>
          <span>{displayedCredits}</span>
        </div>

        {/* Menu ⋮ + dropdown */}
        <div style={{ position: 'relative' }} ref={menuBtnRef}>
          <button
            id="recorder-menu-btn"
            style={iconBtn({ color: menuOpen ? C.text : C.dim })}
            className="app-no-drag"
            title="Menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg width="4" height="16" viewBox="0 0 4 20" fill="currentColor">
              <circle cx="2" cy="2" r="2" />
              <circle cx="2" cy="10" r="2" />
              <circle cx="2" cy="18" r="2" />
            </svg>
          </button>

          {menuOpen && (
            <div
              className="app-no-drag"
              style={{
                position: 'absolute',
                right: '0px',
                top: 'calc(100% + 6px)',
                width: '180px',
                background: '#1a1d26',
                border: '1px solid rgba(255,255,255,0.14)',
                borderRadius: '10px',
                boxShadow: '0 12px 36px rgba(0,0,0,0.7)',
                zIndex: 99999,
                overflow: 'hidden',
                padding: '4px 0',
              }}
            >
              {/* User Email Banner */}
              {user?.email && (
                <div
                  style={{
                    padding: '8px 12px 6px',
                    borderBottom: '1px solid rgba(255,255,255,0.08)',
                    marginBottom: '4px',
                  }}
                >
                  <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: '700' }}>
                    Signed in as
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: '600',
                      color: '#f1f5f9',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                      marginTop: '2px',
                    }}
                    title={user.email}
                  >
                    {user.email}
                  </div>
                </div>
              )}

              {/* Buy Credits */}
              <button
                id="recorder-menu-buy-credits-btn"
                onClick={() => {
                  if (onBuyCredits) onBuyCredits();
                  else window.copilot?.openExternal?.(`${import.meta.env.VITE_BACKEND_URL || 'https://cluekit-backend.onrender.com'}/credits`);
                  setMenuOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  background: 'transparent',
                  border: 'none',
                  color: '#e2e8f0',
                  fontSize: '12px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <span style={{ color: '#818cf8' }}>⚡</span>
                <span>Buy Credits</span>
              </button>

              {/* Divider */}
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.08)', margin: '4px 0' }} />

              {/* Logout */}
              <button
                id="recorder-menu-logout-btn"
                onClick={() => {
                  if (onLogout) onLogout();
                  setMenuOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 12px',
                  background: 'transparent',
                  border: 'none',
                  color: '#f87171',
                  fontSize: '12px',
                  fontWeight: '500',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(248,113,113,0.1)')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
              >
                <span>🚪</span>
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>

        {/* Timer pill (Click to End Interview & go back) */}
        <button
          onClick={handleEndInterview}
          className="app-no-drag"
          title="End interview and deduct credits"
          style={{
            background: C.red,
            border: 'none',
            borderRadius: '20px',
            padding: '4px 12px',
            color: '#fff',
            fontSize: '13px',
            fontWeight: '700',
            letterSpacing: '0.03em',
            flexShrink: 0,
            cursor: 'pointer',
            WebkitAppRegion: 'no-drag',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
          }}
        >
          <span style={{ fontVariantNumeric:'tabular-nums', minWidth:'38px', textAlign:'center', display:'inline-block' }}>{fmtElapsed(elapsed)}</span>
          <span style={{ fontSize: '11px', opacity: 0.8 }}>■ End</span>
        </button>
      </div>

      {/* ══ CHAT INPUT ROW (Appears when Chat button is toggled) ════════════════ */}
      {showChatInput && (
        <div className="app-no-drag" style={{ ...BAR, height:'40px', display:'flex', alignItems:'center', gap:'8px', padding:'0 12px', background:'rgba(30,32,42,0.96)' }}>
          <input
            type="text"
            value={chatInputText}
            onChange={e => setChatInputText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAnswer(); }}
            placeholder="Type your question here and press Enter..."
            autoFocus
            style={{
              flex: 1,
              background: 'rgba(15,16,22,0.8)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: '6px',
              padding: '5px 10px',
              color: C.text,
              fontSize: '12px',
              outline: 'none',
              fontFamily: 'Inter, system-ui, sans-serif',
            }}
          />
          <button onClick={handleAnswer} disabled={!chatInputText.trim()} style={pillBtn({ background: chatInputText.trim() ? '#2563eb' : C.pill, opacity: chatInputText.trim() ? 1 : 0.5, padding:'4px 12px' })} title="Send question">
            Send ↵
          </button>
        </div>
      )}

      {/* ══ ROW 2 — Transcript / status bar ════════════════════════════════════ */}
      <div className="app-drag" style={{ ...BAR, height:'36px', display:'flex', alignItems:'center', gap:'8px', padding:'0 12px', borderBottom: hasContent ? `1px solid ${C.barBdr}` : 'none' }}>
        <Waveform active={isListening}/>

        <span className="app-no-drag" style={{
          flex:1, fontSize:'12px',
          color: errMsg
            ? '#f87171'
            : transcriptText
            ? C.text
            : connecting
            ? '#eab308'
            : 'rgba(140,148,175,0.50)',
          overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', cursor:'default',
        }}>
          {errMsg
            ? `⚠ ${errMsg}`
            : transcriptText
            ? transcriptText
            : connecting
            ? 'Connecting to Deepgram…'
            : isListening
            ? 'Listening… (speak next question)'
            : 'Click the Mic button to start'}
        </span>

        {(finalLines.length > 0 || interimText) && (
          <>
            <button onClick={handleClearTranscript} style={pillBtn({ padding:'3px 9px', fontSize:'11px', opacity:0.8, background:'rgba(239,68,68,0.2)', border:'1px solid rgba(239,68,68,0.4)', color:'#fca5a5' })} className="app-no-drag" title="Clear transcript (Ctrl+Shift+⌫)">
              ✕ Clear
            </button>
            <button style={iconBtn()} className="app-no-drag" title="Expand"><ExpandIcon/></button>
          </>
        )}
      </div>

      {/* ══ ROW 3 — Navigation (prev / next) ═══════════════════════════════════ */}
      {showNav && (
        <div className="app-no-drag" style={{ ...BAR, height:'36px', display:'flex', alignItems:'center', gap:'6px', padding:'0 12px' }}>
          <button onClick={handlePrev} disabled={histIdx <= 0} style={pillBtn({ opacity: histIdx <= 0 ? 0.28 : 0.85, padding:'3px 10px' })} title="Previous (Ctrl←)">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="15 18 9 12 15 6"/></svg>
            Ctrl ←
          </button>

          <button onClick={handleNext} disabled={histIdx >= qaHistory.length-1} style={pillBtn({ opacity: histIdx >= qaHistory.length-1 ? 0.28 : 0.85, padding:'3px 10px' })} title="Next (Ctrl→)">
            Ctrl →
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>

          <span style={{ fontSize:'11px', color:'rgba(130,138,165,0.55)', marginLeft:'4px' }}>
            {histIdx+1} / {qaHistory.length}
          </span>

          <div style={{ flex:1 }}/>

          <button onClick={handleClearHistory} style={pillBtn({ padding:'3px 9px', fontSize:'11px', opacity:0.6 })} title="Clear all (Ctrl+⌫)">
            Clear
            <span style={{ fontSize:'10px', color: C.dim }}>Ctrl ⌫</span>
          </button>
          <button style={iconBtn()} title="Resize"><ExpandIcon/></button>
        </div>
      )}

      {/* ══ Q&A CARD ═══════════════════════════════════════════════════════════ */}
      {(showLive || showHist) && (
        <div ref={cardRef} className="scrollbar-thin" style={{ flex:1, overflowY:'auto', background: C.card, borderRadius:'0 0 12px 12px', padding:'14px 16px', display:'flex', flexDirection:'column', gap:'10px' }}>

          {/* Question row */}
          <div style={{ display:'flex', alignItems:'flex-start', gap:'8px' }}>
            <span style={{ fontSize:'15px', flexShrink:0, marginTop:'1px' }}>💬</span>
            <span style={{ fontSize:'14px', color: C.text, lineHeight:'1.55', flex:1, fontWeight:'500' }}>
              <span style={{ color: C.dim, fontWeight:'400' }}>Question: </span>
              {displayQuestion}
            </span>
            {displayQuestion && <CopyBtn text={displayQuestion}/>}
          </div>

          {/* Divider */}
          <div style={{ height:'1px', background:'rgba(255,255,255,0.08)', margin:'0 -16px' }}/>

          {/* Answer label */}
          <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
            <span style={{ fontSize:'15px' }}>⭐</span>
            <span style={{ fontSize:'13px', color: C.dim }}>Answer</span>
            {displayAnswer && <CopyBtn text={displayAnswer}/>}
          </div>

          {/* Answer content */}
          {answerLoading && !currentAnswer
            ? <ThinkingDots/>
            : <AnswerContent text={displayAnswer}/>
          }

          {/* Footer */}
          <div style={{ display:'flex', alignItems:'center', gap:'8px', marginTop:'auto', paddingTop:'10px', borderTop:'1px solid rgba(255,255,255,0.07)' }}>
            <span style={{ fontSize:'11px', color:'rgba(110,118,148,0.65)' }}>Answer</span>
            <span style={{ fontSize:'11px', color:'rgba(110,118,148,0.40)' }}>·</span>
            <span style={{ fontSize:'11px', color:'rgba(110,118,148,0.65)', fontVariantNumeric:'tabular-nums' }}>
              {showHist && displayEntry?.ts ? fmtTime(displayEntry.ts) : 'just now'}
            </span>
            <div style={{ flex:1 }}/>
            {[['👍','Helpful'],['👎','Not helpful']].map(([e,t]) => (
              <button key={e} title={t} style={{ background:'none', border:'none', cursor:'pointer', fontSize:'15px', opacity:0.45, padding:'0 2px', transition:'opacity 0.15s' }}
                onMouseEnter={ev => ev.currentTarget.style.opacity='0.9'}
                onMouseLeave={ev => ev.currentTarget.style.opacity='0.45'}
              >{e}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
