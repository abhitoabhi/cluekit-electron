# Invisible Copilot MVP (Cluely-style)

Transparent, screen-share-invisible overlay that listens to a meeting/interview
(system audio + your mic), transcribes it live, and gives you a short suggested
answer on demand.

## Architecture

```
renderer (Chromium window, no node access)
  - captures system audio via getDisplayMedia({audio:true}) [loopback]
  - captures mic via getUserMedia
  - mixes both with Web Audio API into one stream
  - MediaRecorder chunks audio every 250ms -> sent to main via IPC

main (Node/Electron process, holds API keys)
  - transparent, frameless, always-on-top BrowserWindow
  - win.setContentProtection(true) -> excludes window from screen capture
    (WDA_EXCLUDEFROMCAPTURE on Windows, NSWindowSharingNone on macOS)
  - forwards audio chunks to a Deepgram streaming websocket
  - Deepgram sends back live transcript -> pushed to renderer + buffered
  - on hotkey (Ctrl+Shift+Enter) or button click, sends last ~40 transcript
    lines to Claude, streams the answer back into the overlay
```

## Setup

```bash
cd cluely-mvp
npm install
cp .env.example .env
# fill in ANTHROPIC_API_KEY and DEEPGRAM_API_KEY in .env
npm start
```

Deepgram free tier gives ~$200 in credit, plenty for MVP testing.
Anthropic key: https://console.anthropic.com/

## Using it

1. Click **Start listening**. Windows will prompt you to pick a screen/window
   to share and check **"Share system audio"** — this is what lets us capture
   the other person's voice on a call. Pick "Entire screen" and tick the audio box.
2. Talk / join your call as normal. Live transcript shows in the small box.
3. Hit **Ctrl+Shift+Enter** (or the "Get answer" button) whenever you want a
   suggested response based on the recent conversation.
4. **Ctrl+Shift+X** toggles click-through, so the overlay stops eating your
   mouse clicks when you're not interacting with it.
5. **Ctrl+Shift+H** hides/shows the whole overlay.
6. **Ctrl+Shift+Arrow keys** nudge the window position.

## Known limitations (this is an MVP, not the full product)

- **System audio capture via getDisplayMedia is the janky part.** It requires
  the user to explicitly check "share system audio" in a picker every time —
  Cluely's real product almost certainly uses a lower-level Windows audio
  loopback API (WASAPI) via a native module to skip that picker entirely.
  That's the natural next step once this loop works end-to-end.
- No persistent notes/summary after the call — this MVP is live-assist only.
- No speaker diarization (can't tell "them" from "you" in the transcript),
  so the Claude prompt just reacts to "whatever was said most recently."
- Single hardcoded model/prompt — no per-context configs (interview vs sales
  call vs exam) yet.
- Content protection (the invisibility) is reasonably solid on Windows via
  Electron's built-in API, but some third-party recording tools that do
  low-level frame grabbing can still sometimes catch it — worth testing
  against whatever tool you actually care about being invisible to.

## Suggested next steps

1. Get the core loop working end-to-end today: audio -> transcript -> answer.
2. Swap getDisplayMedia for a proper WASAPI loopback capture (native module,
   e.g. via `naudiodon` or a small native addon) to drop the screen-picker step.
3. Add a lightweight "context" field (paste your resume/JD) that gets included
   in the Claude system prompt.
4. Add speaker separation so the prompt only reacts to the *other* person.
5. Package with `electron-builder` into a real installer.
