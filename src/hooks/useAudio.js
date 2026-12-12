import { useRef, useCallback } from 'react';

/**
 * useAudio
 * Manages the system audio capture pipeline:
 *   getDisplayMedia → AudioContext → ScriptProcessor → sendAudioChunk
 *
 * @param {boolean} testMode - If true, uses mic (getUserMedia) instead of system audio.
 * @returns {{ startAudio, stopAudio }}
 */
export function useAudio({ testMode }) {
  const audioCtxRef    = useRef(null);
  const processorRef   = useRef(null);
  const streamRef      = useRef(null);

  /** Convert Float32 PCM to Int16 PCM buffer for Deepgram */
  function floatTo16BitPCM(input) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
    }
    return out;
  }

  const startAudio = useCallback(async (overrideTestMode) => {
    const useMic = typeof overrideTestMode === 'boolean' ? overrideTestMode : testMode;
    let stream;

    if (useMic) {
      // Mic mode — useful for dev testing without a system-audio loopback
      stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    } else {
      // System audio via getDisplayMedia (Electron auto-selects loopback via setDisplayMediaRequestHandler)
      stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      // Drop the video track — we only need audio
      stream.getVideoTracks().forEach((t) => t.stop());
    }

    streamRef.current = stream;

    const audioCtx = new AudioContext({ sampleRate: 16000 });
    audioCtxRef.current = audioCtx;

    const audioTracks = stream.getAudioTracks();
    if (!audioTracks.length) {
      const isMac = navigator.userAgent.toLowerCase().includes('mac');
      throw new Error(
        isMac && !useMic
          ? 'System audio unavailable on macOS — enable Screen & System Audio Recording permission in System Settings, or switch to Mic mode.'
          : 'No audio tracks available in stream'
      );
    }

    const src = audioCtx.createMediaStreamSource(stream);
    const processor = audioCtx.createScriptProcessor(4096, 1, 1);
    const silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;

    src.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(audioCtx.destination);
    processorRef.current = processor;

    processor.onaudioprocess = (e) => {
      if (!window.copilot) return;
      const input = e.inputBuffer.getChannelData(0);
      const pcm16 = floatTo16BitPCM(input);
      window.copilot.sendAudioChunk(pcm16.buffer);
    };
  }, [testMode]);

  const stopAudio = useCallback(() => {
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioCtxRef.current) {
      if (audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  }, []);

  return { startAudio, stopAudio };
}
