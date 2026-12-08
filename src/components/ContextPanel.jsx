import React, { useState } from 'react';

// ─── Component ───────────────────────────────────────────────────────────────
export default function ContextPanel({ context, onContextChange, collapsed, onToggle }) {
  const [draft, setDraft] = useState(context);
  const [saved, setSaved] = useState(false);

  function handleSave() {
    onContextChange(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  // Sync if parent resets context
  React.useEffect(() => { setDraft(context); }, [context]);

  return (
    <div className="flex flex-col border-b border-border flex-shrink-0">
      {/* Toggle header */}
      <button
        id="context-toggle"
        onClick={onToggle}
        title="Toggle context panel (Ctrl+Shift+C)"
        aria-expanded={!collapsed}
        aria-controls="context-panel"
        className={[
          'flex items-center justify-between w-full px-2 py-1 bg-transparent border-none cursor-pointer font-[Inter] text-xs font-medium text-text-muted tracking-[0.04em] uppercase text-left transition-all duration-150 flex-shrink-0',
          !collapsed ? 'border-b border-border' : '',
          'hover:bg-bg-hover hover:text-text-secondary',
          'focus-visible:outline focus-visible:outline-1 focus-visible:outline-btn-answer-border focus-visible:-outline-offset-1',
        ].join(' ')}
      >
        Context &amp; Resume
        <span
          className={[
            'text-[9px] opacity-60 transition-transform duration-200',
            collapsed ? '-rotate-90' : 'rotate-0',
          ].join(' ')}
        >
          ▾
        </span>
      </button>

      {/* Collapsible body */}
      <div
        id="context-panel"
        className={[
          'flex flex-col gap-1.5 px-2 py-2 overflow-hidden transition-all duration-[220ms]',
          collapsed ? 'max-h-0 opacity-0 py-0' : 'max-h-[160px] opacity-100',
        ].join(' ')}
      >
        <div>
          <label
            htmlFor="context-textarea"
            className="text-xs text-text-muted tracking-wide block mb-[3px]"
          >
            Paste your resume or job description — sent with every answer request
          </label>
          <textarea
            id="context-textarea"
            placeholder="Senior engineer at Acme Corp, expert in React, Go, distributed systems…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full resize-none bg-bg-input border border-border rounded-sm text-text-secondary font-[Inter] text-sm leading-relaxed px-1.5 py-[5px] h-14 outline-none transition-all duration-150 placeholder:text-text-muted placeholder:opacity-60 scrollbar-thin-white focus:border-border-hover focus:bg-bg-hover"
          />
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <button
            id="save-context-btn"
            onClick={handleSave}
            className="px-2.5 py-1 rounded-sm border border-btn-neutral-border bg-btn-neutral text-text-secondary font-[Inter] text-xs font-medium cursor-pointer transition-all duration-150 tracking-wide hover:bg-btn-neutral-hover hover:text-text-primary focus-visible:outline focus-visible:outline-1 focus-visible:outline-btn-answer-border focus-visible:outline-offset-0.5"
          >
            Save for session
          </button>
          <span
            className={[
              'text-xs text-live transition-opacity duration-300',
              saved ? 'opacity-100' : 'opacity-0',
            ].join(' ')}
          >
            ✓ Saved
          </span>
        </div>
      </div>
    </div>
  );
}
