import React, { useState, useRef, useEffect } from "react";
import FormHeader from "../components/FormHeader";
import { supabase } from "../lib/supabase";
import { fetchCredits, checkBackendHealth, prepareInterviewContext } from "../lib/api";

// ─── Component ────────────────────────────────────────────────────────────────
export default function SetupPage({
  onStart,
  user,
  credits,
  setCredits,
  onLogout,
  onBuyCredits,
}) {
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [checkingCredits, setCheckingCredits] = useState(false);
  const [creditError, setCreditError] = useState("");
  const fileInputRef = useRef(null);

  // Refresh credits on mount so the latest DB credits always show immediately
  useEffect(() => {
    async function loadFreshCredits() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          const creditData = await fetchCredits(session.access_token, session.user?.id, session.user?.email);
          if (creditData && typeof creditData.remaining_minutes === "number") {
            setCredits?.(creditData.remaining_minutes);
          }
        }
      } catch (err) {
        console.warn("[SetupPage] Failed to refresh credits on mount:", err);
      }
    }
    loadFreshCredits();
  }, [setCredits]);

  // Clear insufficient-credits error automatically once credits are topped up
  useEffect(() => {
    if (credits > 0 && creditError) {
      setCreditError("");
    }
  }, [credits, creditError]);

  function handleResumeClick() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (file) setResumeFile(file);
  }

  function handleRemoveResume() {
    setResumeFile(null);
  }

  const canStart = company.trim().length > 0;

  const handleStartInterview = async () => {
    if (!canStart || checkingCredits) return;
    setCreditError("");
    setCheckingCredits(true);

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      const userId = session?.user?.id;
      const email = session?.user?.email;
      let activeCredits = 0;

      if (token) {
        const creditData = await fetchCredits(token, userId, email);
        console.log("Credit data response:", creditData);
        if (creditData && typeof creditData.remaining_minutes === "number") {
          activeCredits = creditData.remaining_minutes;
        }
      }

      if (setCredits && typeof activeCredits === "number") {
        setCredits(activeCredits);
      }

      // Check if user has zero credits
      if (activeCredits <= 0) {
        setCheckingCredits(false);
        setCreditError(
          "You have 0 interview credits remaining. Please purchase credits to start an interview.",
        );
        return;
      }

      // Verify backend is reachable before starting session
      const backendHealthy = await checkBackendHealth();
      if (!backendHealthy) {
        setCheckingCredits(false);
        setCreditError(
          "FastAPI Backend is not reachable on port 8000. Please start the backend (uvicorn app.main:app) before starting the interview.",
        );
        return;
      }

      const interviewContext = await prepareInterviewContext(token, {
        company,
        roleDescription: description,
        resumeFile,
      });

      setCheckingCredits(false);
      onStart?.(interviewContext);
    } catch (err) {
      console.error("[SetupPage] Start interview credit check error:", err);
      setCheckingCredits(false);
      setCreditError(
        "Unable to verify credits. Please check your connection and try again.",
      );
    }
  };

  return (
    <div
      className="flex flex-col w-full h-full bg-white border border-gray-100 rounded-lg overflow-hidden text-gray-800 font-[Inter]"
      style={{ boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}
    >
      <FormHeader
        user={user}
        credits={credits}
        onLogout={onLogout}
        onBuyCredits={onBuyCredits}
      />

      {/* ── Body ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col flex-1 px-5 py-5 gap-5 animate-fade-in overflow-y-auto scrollbar-thin-white">
        {/* Page heading */}
        <div>
          <h2 className="text-[15px] font-semibold text-gray-800 m-0 tracking-tight">
            Set up your interview
          </h2>
          <p className="text-[11px] text-gray-400 mt-0.5 m-0">
            This context is sent with every AI answer request.
          </p>
        </div>

        {/* ── Company Name ───────────────────────────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="company-input"
            className="text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em]"
          >
            Company Name <span className="text-red-400">*</span>
          </label>
          <input
            id="company-input"
            type="text"
            placeholder="e.g. Google, Stripe, Acme Corp…"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-gray-50 text-gray-700 font-[Inter] text-[13px] px-3 py-2.5 outline-none transition-all duration-150 placeholder:text-gray-300 focus:border-[rgba(79,111,224,0.5)] focus:bg-white focus:ring-2 focus:ring-[rgba(79,111,224,0.08)]"
          />
        </div>

        {/* ── Role / Job Description ──────────────────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="description-input"
            className="text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em]"
          >
            Role Description <span className="text-red-400">*</span>
          </label>
          <textarea
            id="description-input"
            rows={4}
            placeholder="e.g. Software Engineer — distributed systems, Go, system design. The role requires strong problem-solving skills…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full resize-none rounded-lg border border-gray-200 bg-gray-50 text-gray-700 font-[Inter] text-[13px] leading-relaxed px-3 py-2.5 outline-none transition-all duration-150 placeholder:text-gray-300 scrollbar-thin-white focus:border-[rgba(79,111,224,0.5)] focus:bg-white focus:ring-2 focus:ring-[rgba(79,111,224,0.08)]"
          />
        </div>

        {/* ── Resume upload ───────────────────────────────────────────────── */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-semibold text-gray-500 uppercase tracking-[0.06em]">
            Resume{" "}
            <span className="normal-case font-normal text-gray-300 tracking-normal">
              (optional)
            </span>
          </label>

          {resumeFile ? (
            /* File attached state */
            <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-[rgba(31,170,109,0.3)] bg-[rgba(31,170,109,0.05)]">
              {/* File icon */}
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#1faa6d"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="flex-shrink-0"
              >
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
              <span
                className="flex-1 text-[12px] font-medium text-[#1faa6d] truncate"
                title={resumeFile.name}
              >
                {resumeFile.name}
              </span>
              <button
                onClick={handleRemoveResume}
                className="app-no-drag text-gray-300 hover:text-gray-500 transition-colors duration-100 border-none bg-transparent cursor-pointer text-[14px] leading-none p-0 flex-shrink-0"
                title="Remove resume"
                aria-label="Remove resume"
              >
                ✕
              </button>
            </div>
          ) : (
            /* Upload button */
            <button
              id="add-resume-btn"
              onClick={handleResumeClick}
              className="app-no-drag flex items-center justify-center gap-2 w-full py-3 rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 text-gray-400 font-[Inter] text-[12px] font-medium cursor-pointer transition-all duration-150 hover:border-[rgba(79,111,224,0.4)] hover:bg-[rgba(79,111,224,0.03)] hover:text-answer"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Upload resume (.pdf, .doc, .txt)
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* Spacer pushes button to bottom */}
        <div className="flex-1" />

        {/* ── Credit Error Warning Alert Box ───────────────────────────────── */}
        {creditError && (
          <div
            id="setup-credit-error-alert"
            className="flex flex-col gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 animate-fade-in"
          >
            <div className="flex items-start gap-2 text-[12px] font-medium leading-snug">
              <span className="text-sm flex-shrink-0">⚡</span>
              <span className="flex-1">{creditError}</span>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                id="setup-buy-credits-btn"
                onClick={() => {
                  if (onBuyCredits) onBuyCredits();
                  else
                    window.copilot?.openExternal?.(
                      `${import.meta.env.VITE_BACKEND_URL || "https://cluekit-backend.onrender.com"}/credits`,
                    );
                }}
                className="app-no-drag px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-[Inter] text-[11px] font-semibold transition-colors duration-150 cursor-pointer border-none shadow-sm flex items-center gap-1.5"
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                </svg>
                Buy Credits
              </button>
            </div>
          </div>
        )}

        {/* ── Start button ────────────────────────────────────────────────── */}
        <button
          id="start-session-btn"
          disabled={!canStart || checkingCredits}
          onClick={handleStartInterview}
          title={
            canStart
              ? "Start interview session"
              : "Add a company & role description to continue"
          }
          className="app-no-drag flex items-center justify-center gap-2 w-full py-3 rounded-xl border-none font-[Inter] text-[14px] font-semibold cursor-pointer transition-all duration-200 tracking-wide flex-shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none"
          style={{
            background: canStart
              ? "linear-gradient(135deg, #1faa6d 0%, #4f6fe0 100%)"
              : "linear-gradient(135deg, #9ca3af 0%, #6b7280 100%)",
            color: "#fff",
            boxShadow: canStart ? "0 4px 16px rgba(79,111,224,0.25)" : "none",
          }}
          onMouseEnter={(e) => {
            if (!canStart || checkingCredits) return;
            e.currentTarget.style.transform = "translateY(-1px)";
            e.currentTarget.style.boxShadow =
              "0 6px 24px rgba(79,111,224,0.35)";
          }}
          onMouseLeave={(e) => {
            if (!canStart || checkingCredits) return;
            e.currentTarget.style.transform = "translateY(0)";
            e.currentTarget.style.boxShadow = canStart
              ? "0 4px 16px rgba(79,111,224,0.25)"
              : "none";
          }}
        >
          {checkingCredits ? (
            <>
              <svg
                className="animate-spin"
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeOpacity="0.25"
                />
                <path
                  d="M12 2a10 10 0 0 1 10 10"
                  stroke="currentColor"
                  strokeLinecap="round"
                />
              </svg>
              Verifying Credits…
            </>
          ) : (
            <>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Start Interview
            </>
          )}
        </button>
      </div>
    </div>
  );
}
