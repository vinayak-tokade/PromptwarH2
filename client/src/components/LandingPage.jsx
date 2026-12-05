import React, { useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Lightbulb,
  Lock,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCheck
} from "lucide-react";

const PREVIEW_ARRAY = [3, 8, 12, 17, 23, 31, 38, 42, 56];

export default function LandingPage({
  theme,
  themeMounted,
  onToggleTheme,
  onStartTutoring
}) {
  const [authMode, setAuthMode] = useState(null); // null | "login" | "signup"
  const [guestLabel, setGuestLabel] = useState("");

  const handleAuthSubmit = (e) => {
    e.preventDefault();
    const cleaned = guestLabel.trim();
    onStartTutoring(cleaned || "Private Learner");
  };

  return (
    <div className="landing-shell">
      <div className="landing-grid">
        {/* Left Brand & Socratic Value / Preview Panel */}
        <section className="landing-left" aria-labelledby="landing-hero-title">
          <div className="landing-brand-row">
            <div className="brand">
              <span className="brand__wordmark">
                index<span className="brand__dot">.</span>
              </span>
              <span className="brand__tagline">
                The AI Learning Companion — Teach, Don’t Tell
              </span>
            </div>
          </div>

          <div className="landing-copy">
            <span className="landing-eyebrow">
              <Sparkles size={13} aria-hidden="true" />
              <span>Binary Search Socratic Tutor</span>
            </span>
            <h1 id="landing-hero-title" className="landing-title">
              Think it through. Don’t just memorize the answer.
            </h1>
            <p className="landing-subtitle">
              Trace binary search step by step—bounds, midpoints, comparisons, and inspection count—while an AI coach guides your reasoning with up to 3 turns, 1 neutral clarification, and 2 progressive hints.
            </p>
          </div>

          {/* Socratic Preview Card */}
          <div className="landing-preview" aria-label="Binary search workspace preview">
            <div className="landing-preview__top">
              <span className="landing-preview__label">Concept Card Preview</span>
              <span className="target-badge">Find target = 31</span>
            </div>

            <div className="landing-preview__array" aria-hidden="true">
              {PREVIEW_ARRAY.map((num, idx) => (
                <div
                  key={idx}
                  className={`preview-tile ${num === 31 ? "preview-tile--target" : ""}`}
                >
                  <span className="preview-tile__val">{num}</span>
                  <span className="preview-tile__idx">{idx}</span>
                </div>
              ))}
            </div>

            <div className="landing-preview__chat">
              <div className="preview-msg preview-msg--learner">
                “I think 31 is near the middle, maybe index 4?”
              </div>
              <div className="preview-msg preview-msg--tutor">
                <div className="preview-msg__head">
                  <Bot size={14} aria-hidden="true" />
                  <span className="msg-badge msg-badge--hint">
                    <Lightbulb size={11} aria-hidden="true" />
                    <span>Hint 1</span>
                  </span>
                </div>
                <p>
                  Start with <code>low = 0</code> and <code>high = 8</code>. Compute{" "}
                  <code>mid = floor((0 + 8) / 2)</code>, inspect that value, and compare it with <code>31</code>.
                </p>
              </div>
            </div>

            <div className="landing-preview__telemetry">
              <span>Turns: 3 max</span>
              <span>·</span>
              <span>Hints: 2 max</span>
              <span>·</span>
              <span>Clarification: 1 max</span>
            </div>
          </div>
        </section>

        {/* Right Auth & Instant-Launch Panel */}
        <section className="landing-right" aria-label="Launch tutoring session">
          <div className="landing-topbar">
            <span className="status-pill status-pill--private">
              <Lock size={12} aria-hidden="true" />
              <span>Private · Zero data stored</span>
            </span>

            <button
              type="button"
              className="btn btn--secondary btn--sm theme-toggle-btn"
              onClick={onToggleTheme}
              aria-label={
                themeMounted
                  ? `Switch to ${theme === "dark" ? "light" : "dark"} mode`
                  : "Toggle color theme"
              }
            >
              {themeMounted && theme === "dark" ? (
                <>
                  <Sun size={14} aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon size={14} aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>

          <div className="auth-card">
            <div className="auth-card__header">
              <h2 className="auth-card__title">Get started</h2>
              <p className="auth-card__desc">
                Jump straight into the interactive binary search challenge with zero setup.
              </p>
            </div>

            <button
              type="button"
              className="btn btn--primary btn--lg auth-card__cta"
              onClick={() => onStartTutoring("Private Learner")}
            >
              <span>Start Tutoring Now (No Login Required)</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>

            <div className="auth-divider">
              <span>or use a session label</span>
            </div>

            <div className="auth-btn-row">
              <button
                type="button"
                className={`btn btn--secondary ${authMode === "login" ? "btn--selected" : ""}`}
                aria-expanded={authMode === "login"}
                onClick={() => setAuthMode(authMode === "login" ? null : "login")}
              >
                Log in
              </button>
              <button
                type="button"
                className={`btn btn--secondary ${authMode === "signup" ? "btn--selected" : ""}`}
                aria-expanded={authMode === "signup"}
                onClick={() => setAuthMode(authMode === "signup" ? null : "signup")}
              >
                Sign up
              </button>
            </div>

            {authMode && (
              <form className="guest-pass-form" onSubmit={handleAuthSubmit}>
                <div className="guest-pass-form__note">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <span>
                    {authMode === "login"
                      ? "Instant guest access: no password or account needed."
                      : "Privacy-first mode: no profile or personal data is saved."}
                  </span>
                </div>
                <label htmlFor="guest-session-name" className="sr-only">
                  Optional session display name
                </label>
                <input
                  id="guest-session-name"
                  type="text"
                  maxLength={32}
                  className="guest-pass-form__input"
                  value={guestLabel}
                  onChange={(e) => setGuestLabel(e.target.value)}
                  placeholder="Optional display name (e.g., Judge or Alex)"
                />
                <button type="submit" className="btn btn--primary">
                  <UserCheck size={15} aria-hidden="true" />
                  <span>Continue to Tutor Workspace</span>
                </button>
              </form>
            )}

            <ul className="auth-checklist">
              <li>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Server-enforced turn, hint, and solution rules</span>
              </li>
              <li>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Automatic rule-based fallback if AI is unavailable</span>
              </li>
              <li>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>Evidence-based summary with zero arbitrary percentages</span>
              </li>
            </ul>
          </div>

          <footer className="landing-footer">
            <span>Index — Teach, Don’t Tell</span>
            <span>·</span>
            <span>Epistemic Binary Search Companion</span>
          </footer>
        </section>
      </div>
    </div>
  );
}
