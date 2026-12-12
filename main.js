require("dotenv").config();
const {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  screen,
  session,
  desktopCapturer,
  shell,
  systemPreferences,
} = require("electron");
const path = require("path");
const WebSocket = require("ws");

const BACKEND_WS_URL = process.env.BACKEND_WS_URL || "wss://cluekit-backend.onrender.com";
const BACKEND_HTTP_URL = process.env.BACKEND_HTTP_URL || "https://cluekit-backend.onrender.com";

let mainWindow = null;
let backendSocket = null;
let currentSessionToken = null;
let pendingAuthUrl = null;
let interviewStartTime = null;   // tracks when interview started (for REST deduction)
let currentSessionId = null;     // session ID from backend
let currentInterviewContext = null; // company, role_description, resume_summary
let quitAfterInterviewEnd = false; // hide immediately and quit once credits are deducted
let pingInterval = null;         // heartbeat + live credit sync during interview

// Register custom protocol client for cluekit://
if (process.defaultApp) {
  if (process.argv.length >= 2) {
    app.setAsDefaultProtocolClient("cluekit", process.execPath, [
      path.resolve(process.argv[1]),
    ]);
  }
} else {
  app.setAsDefaultProtocolClient("cluekit");
}

// Check initial argv for deep link
const initialDeepLink = process.argv.find((arg) =>
  arg.startsWith("cluekit://")
);
if (initialDeepLink) {
  pendingAuthUrl = initialDeepLink;
}

// Ensure single instance lock (Windows deep link handling)
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on("second-instance", (event, commandLine) => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
    const rawArg = commandLine.find(
      (arg) => typeof arg === "string" && arg.includes("cluekit://")
    );
    if (rawArg) {
      const url = rawArg.replace(/^"/, "").replace(/"$/, "");
      if (mainWindow && mainWindow.webContents) {
        mainWindow.webContents.send("auth-callback", url);
      } else {
        pendingAuthUrl = url;
      }
    }
  });
}

// macOS deep link handling
app.on("open-url", (event, url) => {
  event.preventDefault();
  if (url.startsWith("cluekit://")) {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
    if (mainWindow && mainWindow.webContents) {
      mainWindow.webContents.send("auth-callback", url);
    } else {
      pendingAuthUrl = url;
    }
  }
});

const CLICK_THROUGH_DEFAULT = false;

function createWindow() {
  const { width } = screen.getPrimaryDisplay().workAreaSize;

  mainWindow = new BrowserWindow({
    width: 420,
    height: 380,
    x: width - 440,
    y: 40,
    icon: path.join(__dirname, "build", process.platform === "win32" ? "icon.ico" : "icon.png"),
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: true,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Exclude window from screen capture / recording (Google Meet, Zoom, Teams)
  mainWindow.setContentProtection(true);

  if (process.platform === "darwin") {
    // Hide from macOS Dock, Cmd+Tab, and Mission Control during screen shares
    app.dock?.hide();
    mainWindow.setHiddenInMissionControl?.(true);
  }

  mainWindow.loadFile(path.join(__dirname, "renderer", "index.html"));

  mainWindow.webContents.on("did-finish-load", () => {
    if (pendingAuthUrl && mainWindow) {
      mainWindow.webContents.send("auth-callback", pendingAuthUrl);
      pendingAuthUrl = null;
    }
  });

  mainWindow.setIgnoreMouseEvents(CLICK_THROUGH_DEFAULT);
}

function registerShortcuts() {
  // Toggle click-through
  globalShortcut.register("CommandOrControl+Shift+X", () => {
    if (!mainWindow) return;
    mainWindow.webContents.send("toggle-click-through");
  });

  // Show/hide overlay entirely
  globalShortcut.register("CommandOrControl+Shift+H", () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) mainWindow.hide();
    else mainWindow.show();
  });

  // Trigger screenshot analysis with Ctrl+Shift+Enter
  globalShortcut.register("CommandOrControl+Shift+Enter", () => {
    triggerScreenshotAnalysis();
  });

  // Nudge window position
  const nudge = (dx, dy) => {
    if (!mainWindow) return;
    const [x, y] = mainWindow.getPosition();
    mainWindow.setPosition(x + dx, y + dy);
  };
  globalShortcut.register("CommandOrControl+Shift+Up", () => nudge(0, -20));
  globalShortcut.register("CommandOrControl+Shift+Down", () => nudge(0, 20));
  globalShortcut.register("CommandOrControl+Shift+Left", () => nudge(-20, 0));
  globalShortcut.register("CommandOrControl+Shift+Right", () => nudge(20, 0));
}

// Window control IPC handlers
ipcMain.on("set-click-through", (event, ignore) => {
  if (!mainWindow) return;
  mainWindow.setIgnoreMouseEvents(ignore, { forward: true });
});

ipcMain.on("set-opacity", (event, opacity) => {
  if (!mainWindow) return;
  const clamped = Math.max(0.25, Math.min(1, Number(opacity) || 1));
  mainWindow.setOpacity(clamped);
});

ipcMain.on("resize-window", (event, w, h) => {
  if (!mainWindow) return;
  const { workArea } = screen.getDisplayMatching(mainWindow.getBounds());
  const [curX, curY] = mainWindow.getPosition();
  const targetW = Math.min(w, workArea.width - 20);
  const targetH = Math.min(h, workArea.height - 20);
  const nextX = Math.max(workArea.x, Math.min(curX, workArea.x + workArea.width - targetW - 10));
  const nextY = Math.max(workArea.y, Math.min(curY, workArea.y + workArea.height - targetH - 10));
  mainWindow.setBounds({ x: Math.round(nextX), y: Math.round(nextY), width: Math.round(targetW), height: Math.round(targetH) });
});

ipcMain.on("close-window", () => {
  if (!mainWindow) return;
  mainWindow.close();
});

ipcMain.on("minimize-window", () => {
  if (!mainWindow) return;
  mainWindow.minimize();
});

ipcMain.on("open-external", (event, url) => {
  shell.openExternal(url);
});

// Store session token from Supabase Auth
ipcMain.on("set-session-token", (event, token) => {
  currentSessionToken = token;
});

// ---- Backend WebSocket Interview Flow ----

function connectToBackendInterview(token) {
  const startPayload = JSON.stringify({
    type: "start_interview",
    ...(currentInterviewContext || {}),
  });

  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    if (currentSessionId) {
      mainWindow?.webContents.send("transcription-status", "connected");
    } else {
      backendSocket.send(startPayload);
    }
    return;
  }

  if (backendSocket && backendSocket.readyState === WebSocket.CONNECTING) {
    console.log("[Backend WS] Connection already in progress...");
    return;
  }

  const wsUrl = `${BACKEND_WS_URL}/ws/interview?token=${encodeURIComponent(token)}`;
  backendSocket = new WebSocket(wsUrl);

  const connectTimeout = setTimeout(() => {
    if (backendSocket && backendSocket.readyState !== WebSocket.OPEN) {
      console.error("[Backend WS] Connection timed out after 55s");
      try { backendSocket.terminate(); } catch {}
      backendSocket = null;
      mainWindow?.webContents.send(
        "transcription-error",
        "Connection timed out. Please click Mic to retry."
      );
    }
  }, 55000);

  backendSocket.on("open", () => {
    clearTimeout(connectTimeout);
    console.log("[Backend WS] Connected successfully, starting interview...");
    interviewStartTime = Date.now();  // mark start time on WS open
    backendSocket.send(startPayload);
  });

  backendSocket.on("message", (data) => {
    try {
      const msg = JSON.parse(data.toString());
      const msgType = msg.type;

      if (msgType === "interview_started") {
        console.log("[Backend WS] Interview started:", msg.session_id);
        currentSessionId = msg.session_id;
        interviewStartTime = Date.now();  // reset to server-confirmed start
        if (pingInterval) clearInterval(pingInterval);
        pingInterval = setInterval(() => {
          if (backendSocket && backendSocket.readyState === WebSocket.OPEN && currentSessionId) {
            backendSocket.send(JSON.stringify({ type: "ping" }));
          }
        }, 15000);
        mainWindow?.webContents.send("transcription-status", "connected");
        mainWindow?.webContents.send("credits-updated", {
          remaining_seconds: msg.remaining_seconds,
          remaining_minutes: Math.max(0, Math.ceil(msg.remaining_seconds / 60)),
        });
      } else if (msgType === "transcript") {
        if (msg.is_final) {
          mainWindow?.webContents.send("transcript-final", msg.text);
        } else {
          mainWindow?.webContents.send("transcript-interim", msg.text);
        }
      } else if (msgType === "answer_start") {
        mainWindow?.webContents.send("answer-loading");
      } else if (msgType === "answer_chunk") {
        mainWindow?.webContents.send("answer-chunk", msg.text);
      } else if (msgType === "answer_complete") {
        mainWindow?.webContents.send("answer-done");
      } else if (msgType === "timer_update") {
        mainWindow?.webContents.send("timer-update", msg);
        mainWindow?.webContents.send("credits-updated", {
          remaining_seconds: msg.remaining_seconds,
          remaining_minutes: Math.max(0, Math.ceil(msg.remaining_seconds / 60)),
        });
      } else if (msgType === "interview_ended") {
        if (pingInterval) { clearInterval(pingInterval); pingInterval = null; }
        console.log("[Backend WS] Interview ended. Remaining:", msg.remaining_seconds, "min:", msg.remaining_minutes);
        mainWindow?.webContents.send("transcription-status", "disconnected");
        mainWindow?.webContents.send("credits-updated", {
          remaining_seconds: msg.remaining_seconds,
          remaining_minutes: msg.remaining_minutes,
        });
        // Notify React that the interview officially ended (triggers navigation + credit update)
        mainWindow?.webContents.send("interview-ended", {
          elapsed_seconds: msg.elapsed_seconds,
          remaining_seconds: msg.remaining_seconds,
          remaining_minutes: msg.remaining_minutes,
        });
        if (backendSocket) {
          backendSocket.close();
          backendSocket = null;
        }
        if (quitAfterInterviewEnd) {
          app.quit();
        }
      } else if (msgType === "error") {
        console.error("[Backend WS Error]", msg.code, msg.message);
        if (msg.code === "ANSWER_IN_PROGRESS" || msg.code === "LLM_ERROR") {
          mainWindow?.webContents.send("answer-error", msg.message);
        } else {
          mainWindow?.webContents.send("transcription-error", msg.message);
        }
      }
    } catch (err) {
      console.error("[Backend WS] Message parsing error:", err);
    }
  });

  backendSocket.on("error", (err) => {
    clearTimeout(connectTimeout);
    console.error("[Backend WS] Socket error:", err.message);
    mainWindow?.webContents.send(
      "transcription-error",
      `Backend connection error: ${err.message}.`
    );
    backendSocket = null;
  });

  backendSocket.on("close", (code, reason) => {
    clearTimeout(connectTimeout);
    if (pingInterval) { clearInterval(pingInterval); pingInterval = null; }
    console.log(`[Backend WS] Socket closed. code=${code} reason=${reason?.toString()}`);
    backendSocket = null;
    currentSessionId = null;
    mainWindow?.webContents.send("transcription-status", "disconnected");
  });
}

// ── Deduct credits via REST (reliable fallback that doesn't need WS) ──────────
async function deductCreditsViaRest(secondsUsed, sessionId) {
  if (!currentSessionToken || secondsUsed <= 0) return;
  try {
    // Electron 32 has built-in fetch via net module
    const { net } = require('electron');
    const res = await net.fetch(`${BACKEND_HTTP_URL}/api/credits/deduct`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${currentSessionToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        seconds_used: secondsUsed,
        session_id: sessionId || 'electron-direct',
      }),
    });
    const data = await res.json();
    console.log('[Credits] REST deduct result:', data);
    if (data && typeof data.remaining_minutes === 'number') {
      mainWindow?.webContents.send('credits-updated', {
        remaining_seconds: data.remaining_seconds,
        remaining_minutes: data.remaining_minutes,
      });
      mainWindow?.webContents.send('interview-ended', {
        elapsed_seconds: secondsUsed,
        remaining_seconds: data.remaining_seconds,
        remaining_minutes: data.remaining_minutes,
      });
    }
  } catch (err) {
    console.error('[Credits] REST deduct failed:', err.message);
  } finally {
    if (quitAfterInterviewEnd) {
      app.quit();
    }
  }
}

ipcMain.on("start-transcription", (event, interviewContext) => {
  if (!currentSessionToken) {
    mainWindow?.webContents.send(
      "transcription-error",
      "Authentication token missing. Please log in first."
    );
    return;
  }
  currentInterviewContext = interviewContext || null;
  // Mark start time immediately (WS open might take a moment)
  interviewStartTime = Date.now();
  console.log('[Start Interview] interviewStartTime set, connecting to backend...');
  connectToBackendInterview(currentSessionToken);
});

ipcMain.on("clear-transcript", () => {
  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    backendSocket.send(JSON.stringify({ type: "clear_transcript" }));
  }
});

ipcMain.on("audio-chunk", (event, chunk) => {
  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    const buf = Buffer.from(chunk);
    backendSocket.send(buf);
  }
});

ipcMain.on("end-and-quit", () => {
  quitAfterInterviewEnd = true;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setOpacity(1);
    mainWindow.hide();
  }

  const elapsedSeconds = interviewStartTime
    ? Math.round((Date.now() - interviewStartTime) / 1000)
    : 0;

  console.log(`[End & Quit] elapsed=${elapsedSeconds}s sessionId=${currentSessionId}`);

  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    backendSocket.send(JSON.stringify({ type: "stop_interview" }));
    setTimeout(() => app.quit(), 2500);
  } else if (elapsedSeconds > 0) {
    deductCreditsViaRest(elapsedSeconds, currentSessionId || "no-ws-session");
    setTimeout(() => app.quit(), 2500);
  } else {
    app.quit();
  }

  interviewStartTime = null;
  currentSessionId = null;
});

ipcMain.on("stop-transcription", () => {
  // Calculate elapsed time for credit deduction
  const elapsedSeconds = interviewStartTime
    ? Math.round((Date.now() - interviewStartTime) / 1000)
    : 0;

  console.log(`[Stop Interview] elapsed=${elapsedSeconds}s sessionId=${currentSessionId}`);

  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    // WS path: send stop_interview, backend will deduct and respond with interview_ended
    backendSocket.send(JSON.stringify({ type: "stop_interview" }));
    console.log('[Stop Interview] Sent stop_interview via WebSocket');
  } else {
    // REST fallback: WS not connected, deduct via HTTP directly
    console.log('[Stop Interview] WS not connected — using REST fallback for credit deduction');
    mainWindow?.webContents.send("transcription-status", "disconnected");
    if (elapsedSeconds > 0) {
      deductCreditsViaRest(elapsedSeconds, currentSessionId || 'no-ws-session');
    }
  }

  // Reset session tracking
  interviewStartTime = null;
  currentSessionId = null;
});

// Trigger LLM Answer on explicit user request
ipcMain.on("trigger-answer", (event, question) => {
  if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
    backendSocket.send(
      JSON.stringify({
        type: "answer_request",
        question: question || "Please provide the solution to this question.",
      })
    );
  } else {
    mainWindow?.webContents.send(
      "answer-error",
      "Interview session is not active. Click Start to begin."
    );
  }
});

// Screenshot analysis triggered from shortcut or UI
async function triggerScreenshotAnalysis() {
  const questionText = "📸 Screen Capture Analysis — analyze the problem shown on screen.";
  mainWindow?.webContents.send("answer-loading", "📸 Screen Capture Analysis");

  try {
    const sources = await desktopCapturer.getSources({
      types: ["screen"],
      thumbnailSize: { width: 1920, height: 1080 },
    });

    if (!sources || sources.length === 0) {
      mainWindow?.webContents.send("answer-error", "Unable to capture screen.");
      return;
    }

    const imageBase64 = sources[0].thumbnail.toDataURL();

    if (backendSocket && backendSocket.readyState === WebSocket.OPEN) {
      backendSocket.send(
        JSON.stringify({
          type: "answer_request",
          question: questionText,
          image: imageBase64,
        })
      );
    } else {
      mainWindow?.webContents.send(
        "answer-error",
        "Interview session is not active. Click Start to begin."
      );
    }
  } catch (err) {
    console.error("[Screenshot error]", err);
    mainWindow?.webContents.send("answer-error", err.message);
  }
}

ipcMain.on("trigger-screenshot", () => triggerScreenshotAnalysis());

function registerPermissionHandlers() {
  session.defaultSession.setPermissionRequestHandler(
    (webContents, permission, callback) => {
      if (permission === "media") callback(true);
      else callback(false);
    },
  );

  session.defaultSession.setPermissionCheckHandler(
    (webContents, permission) => {
      return permission === "media";
    },
  );

  session.defaultSession.setDisplayMediaRequestHandler((request, callback) => {
    desktopCapturer.getSources({ types: ["screen"] }).then((sources) => {
      if (!sources.length) {
        callback({});
        return;
      }
      callback({ video: sources[0], audio: "loopback" });
    });
  });
}

function isNewerVersion(latest, current) {
  const a = String(latest).replace(/^v/, "").split(".").map(Number);
  const b = String(current).replace(/^v/, "").split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] || 0) - (b[i] || 0);
    if (diff !== 0) return diff > 0;
  }
  return false;
}

function setupAutoUpdater() {
  if (!app.isPackaged) return;

  if (process.platform === "win32") {
    try {
      const { autoUpdater } = require("electron-updater");
      autoUpdater.autoDownload = true;
      autoUpdater.autoInstallOnAppQuit = true;

      autoUpdater.on("update-downloaded", (info) => {
        mainWindow?.webContents.send("update-available-info", {
          version: info.version,
          canAutoInstall: true,
        });
      });

      autoUpdater.on("error", (err) => {
        console.warn("[AutoUpdater] error:", err?.message || err);
      });

      ipcMain.on("install-update", () => {
        autoUpdater.quitAndInstall(false, true);
      });

      setTimeout(() => {
        autoUpdater.checkForUpdates().catch(() => {});
      }, 4000);
    } catch (e) {
      console.warn("[AutoUpdater] init failed:", e.message);
    }
    return;
  }

  // macOS unsigned fallback: check latest GitHub Release and offer 1-click download
  if (process.platform === "darwin") {
    setTimeout(async () => {
      try {
        const { net } = require("electron");
        const res = await net.fetch(
          "https://api.github.com/repos/abhitoabhi/cluekit-electron/releases/latest",
          { headers: { "User-Agent": "ClueKit-AI-Updater" } }
        );
        if (!res.ok) return;
        const release = await res.json();
        const latestVer = release?.tag_name || "";
        if (latestVer && isNewerVersion(latestVer, app.getVersion())) {
          const dmgAsset = (release.assets || []).find((a) =>
            String(a.name || "").endsWith(".dmg")
          );
          mainWindow?.webContents.send("update-available-info", {
            version: latestVer.replace(/^v/, ""),
            canAutoInstall: false,
            downloadUrl:
              dmgAsset?.browser_download_url ||
              "https://github.com/abhitoabhi/cluekit-electron/releases/latest",
          });
        }
      } catch (e) {
        console.warn("[macOS Update Check] failed:", e.message);
      }
    }, 4000);
  }
}

app.whenReady().then(async () => {
  if (process.platform === "darwin") {
    try {
      await systemPreferences.askForMediaAccess("microphone");
    } catch (e) {
      console.warn("[macOS] Microphone permission prompt skipped:", e.message);
    }
  }
  registerPermissionHandlers();
  createWindow();
  registerShortcuts();
  setupAutoUpdater();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
  if (backendSocket) {
    backendSocket.close();
    backendSocket = null;
  }
});

app.on("window-all-closed", () => {
  app.quit();
});
