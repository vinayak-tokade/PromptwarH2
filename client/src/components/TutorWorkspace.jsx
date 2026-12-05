import React, { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Bot,
  Compass,
  Eye,
  HelpCircle,
  Lightbulb,
  Loader2,
  Lock,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles
} from "lucide-react";

function getBadgeInfo(action) {
  switch (action) {
    case "clarify":
      return { label: "Neutral clarification", className: "msg-badge--clarify", Icon: HelpCircle };
    case "hint_1":
      return { label: "Hint 1", className: "msg-badge--hint", Icon: Lightbulb };
    case "hint_2":
      return { label: "Hint 2", className: "msg-badge--hint", Icon: Lightbulb };
    case "redirect":
      return { label: "Guided redirect", className: "msg-badge--redirect", Icon: Compass };
    case "complete_success":
      return { label: "Complete", className: "msg-badge--success", Icon: Sparkles };
    case "reveal_solution":
      return { label: "Worked solution", className: "msg-badge--solution", Icon: Eye };
    default:
      return null;
  }
}

function getSummaryTone(label) {
  switch (label) {
    case "Demonstrated Understanding":
      return "summary-badge--green";
    case "Developing":
      return "summary-badge--amber";
    case "Getting Started":
      return "summary-badge--blue";
    default:
      return "summary-badge--blue";
  }
}

function WorkedSolutionCard({ text, isFallback, fallbackReason }) {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  const intro = lines[0] && !lines[0].startsWith("1.") ? lines[0] : null;
  const steps = lines.filter((l) => l !== intro);

  return (
    <div className="solution-card" role="region" aria-label="Worked solution">
      <div className="solution-card__header">
        <span className="msg-badge msg-badge--solution">
          <Eye size={12} aria-hidden="true" />
          <span>Worked solution</span>
        </span>
        {isFallback && (
          <span
            className="msg-badge msg-badge--fallback"
            title={fallbackReason || "Rule-based fallback tutor active"}
          >
            Rule-based fallback tutor
          </span>
        )}
      </div>

      {intro && <p className="solution-card__intro">{intro}</p>}

      <div className="solution-card__steps">
        {steps.map((line, i) => (
          <div key={i} className="solution-card__step">
            <code>{line}</code>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TutorWorkspace({
  messages,
  draft,
  onDraftChange,
  onSubmitAnswer,
  onShowSolution,
  onStartNewRun,
  isLoading,
  meta,
  summary,
  errorMsg
}) {
  const feedRef = useRef(null);
  const feedEndRef = useRef(null);
  const isUserScrolledUpRef = useRef(false);
  const [hasUnreadBelow, setHasUnreadBelow] = useState(false);
  const prevCountRef = useRef(0);
  const prevSummaryRef = useRef(null);

  const turnsUsed = meta?.turnsUsed ?? 0;
  const maxTurns = meta?.maxTurns ?? 3;
  const isFinished = Boolean(meta?.isFinished);
  const isFallback = meta?.mode === "fallback";
  const currentTurnLabel = isFinished
    ? `Completed (${turnsUsed}/${maxTurns} turns)`
    : `Turn ${Math.min(turnsUsed + 1, maxTurns)} of ${maxTurns}`;

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const scrolledUp = distanceFromBottom > 64;
    isUserScrolledUpRef.current = scrolledUp;
    if (!scrolledUp) {
      setHasUnreadBelow(false);
    }
  };

  const scrollToLatest = (behavior = "smooth") => {
    feedEndRef.current?.scrollIntoView({ behavior, block: "end" });
    setHasUnreadBelow(false);
    isUserScrolledUpRef.current = false;
  };

  useEffect(() => {
    const newCount = messages.length;
    const lastMessage = messages[newCount - 1];
    const addedMessage = newCount > prevCountRef.current;
    const summaryJustAppeared = Boolean(summary) && !prevSummaryRef.current;
    prevCountRef.current = newCount;
    prevSummaryRef.current = summary;

    if (newCount === 0 && !summary) {
      isUserScrolledUpRef.current = false;
      setHasUnreadBelow(false);
      return;
    }

    // Always scroll smoothly when the learner just submitted a message.
    // For incoming tutor replies or summary card, only auto-scroll if the user hasn't scrolled up to read earlier history.
    if (lastMessage?.role === "learner" || !isUserScrolledUpRef.current) {
      scrollToLatest("smooth");
    } else if (addedMessage || summaryJustAppeared) {
      setHasUnreadBelow(true);
    }
  }, [messages, summary, isLoading]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isFinished && !isLoading) {
        onSubmitAnswer();
      }
    }
  };

  return (
    <section className="workspace-col" aria-labelledby="workspace-heading">
      <div className="workspace-card">
        {/* Header */}
        <div className="workspace-header">
          <div>
            <h2 id="workspace-heading" className="workspace-header__title">
              Let’s work it out.
            </h2>
            <p className="workspace-header__subtitle">
              Walk through your reasoning step by step—bounds, midpoints, updates, final index, and inspection count.
            </p>
          </div>

          <div className="workspace-meta" aria-label="Session status">
            <span className="meta-pill meta-pill--turn">{currentTurnLabel}</span>
            <span className="meta-pill meta-pill--private">
              <Lock size={12} aria-hidden="true" />
              <span>Private session</span>
            </span>
            {isFallback ? (
              <span
                className="meta-pill meta-pill--fallback"
                title={meta?.fallbackReason || "Rule-based fallback tutor active"}
              >
                <ShieldAlert size={12} aria-hidden="true" />
                <span>Rule-based fallback tutor</span>
              </span>
            ) : (
              <span className="meta-pill meta-pill--ai">
                <Sparkles size={12} aria-hidden="true" />
                <span>Gemini AI tutor</span>
              </span>
            )}
          </div>
        </div>

        {/* Fallback notice banner when active */}
        {isFallback && (
          <div className="fallback-banner" role="status">
            <ShieldAlert size={15} className="fallback-banner__icon" aria-hidden="true" />
            <span>
              <strong>Rule-based fallback tutor active</strong>
              {meta?.fallbackReason ? ` (${meta.fallbackReason})` : ""}. All Socratic guidance, hint limits, and worked-solution rules remain enforced on the server.
            </span>
          </div>
        )}

        {/* Chat Feed */}
        <div className="chat-feed-wrap">
          <div
            ref={feedRef}
            className="chat-feed"
            role="log"
            aria-live="polite"
            aria-busy={isLoading}
            aria-label="Tutoring conversation"
            onScroll={handleFeedScroll}
          >
            {/* Initial prompt bubble */}
            <div className="msg-row msg-row--tutor">
              <div className="tutor-avatar" aria-hidden="true">
                <Bot size={16} />
              </div>
              <div className="msg-bubble msg-bubble--tutor">
                <div className="msg-bubble__badges">
                  <span className="msg-badge msg-badge--neutral">Session prompt</span>
                  {isFallback && (
                    <span className="msg-badge msg-badge--fallback">
                      Rule-based fallback tutor
                    </span>
                  )}
                </div>
                <p className="msg-bubble__text">
                  Using the array <code>[3, 8, 12, 17, 23, 31, 38, 42, 56]</code>, trace how binary search locates{" "}
                  <strong>31</strong>. Explain your starting bounds, every midpoint and value checked, how the bounds update, the final index, and how many middle elements were inspected.
                </p>
              </div>
            </div>

            {messages.map((msg) => {
              if (msg.role === "learner") {
                return (
                  <div key={msg.id} className="msg-row msg-row--learner">
                    <div className="msg-bubble msg-bubble--learner">
                      <span className="sr-only">Your answer: </span>
                      <p className="msg-bubble__text msg-bubble__text--pre">
                        {msg.text}
                      </p>
                    </div>
                  </div>
                );
              }

              if (msg.action === "reveal_solution") {
                return (
                  <div key={msg.id} className="msg-row msg-row--tutor msg-row--wide">
                    <div className="tutor-avatar" aria-hidden="true">
                      <Bot size={16} />
                    </div>
                    <WorkedSolutionCard
                      text={msg.text}
                      isFallback={msg.mode === "fallback"}
                      fallbackReason={msg.fallbackReason}
                    />
                  </div>
                );
              }

              const badge = getBadgeInfo(msg.action);

              return (
                <div key={msg.id} className="msg-row msg-row--tutor">
                  <div className="tutor-avatar" aria-hidden="true">
                    <Bot size={16} />
                  </div>
                  <div className="msg-bubble msg-bubble--tutor">
                    {(badge || msg.mode === "fallback") && (
                      <div className="msg-bubble__badges">
                        {badge && (
                          <span className={`msg-badge ${badge.className}`}>
                            <badge.Icon size={12} aria-hidden="true" />
                            <span>{badge.label}</span>
                          </span>
                        )}
                        {msg.mode === "fallback" && (
                          <span className="msg-badge msg-badge--fallback">
                            Rule-based fallback tutor
                          </span>
                        )}
                      </div>
                    )}
                    <p className="msg-bubble__text msg-bubble__text--pre">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            })}

            {isLoading && (
              <div className="msg-row msg-row--tutor" role="status" aria-label="Tutor is thinking">
                <div className="tutor-avatar" aria-hidden="true">
                  <Bot size={16} />
                </div>
                <div className="msg-bubble msg-bubble--tutor msg-bubble--typing">
                  <div className="typing-header">
                    <Loader2 size={14} className="spin-icon" aria-hidden="true" />
                    <span className="typing-label">Thinking…</span>
                  </div>
                  <div className="typing-skeleton" aria-hidden="true">
                    <span className="skeleton-line skeleton-line--lg" />
                    <span className="skeleton-line skeleton-line--sm" />
                  </div>
                </div>
              </div>
            )}

            {/* End-of-run Summary Card */}
            {isFinished && summary && (
              <div
                className="summary-card"
                role="region"
                aria-labelledby="summary-label-heading"
              >
                <div className="summary-card__top">
                  <span className="summary-card__eyebrow">Run summary</span>
                  <span
                    id="summary-label-heading"
                    className={`summary-badge ${getSummaryTone(summary.label)}`}
                  >
                    {summary.label}
                  </span>
                </div>

                <div className="summary-card__section">
                  <div className="summary-card__heading">Evidence</div>
                  <p className="summary-card__text">{summary.reason}</p>
                </div>

                <div className="summary-card__section">
                  <div className="summary-card__heading">Recommended next step</div>
                  <p className="summary-card__text">
                    <ArrowRight size={14} className="summary-card__arrow" aria-hidden="true" />
                    <span>{summary.next_step}</span>
                  </p>
                </div>

                <div className="summary-card__actions">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={onStartNewRun}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Start New Run</span>
                  </button>
                </div>
              </div>
            )}

            <div ref={feedEndRef} />
          </div>

          {hasUnreadBelow && (
            <button
              type="button"
              className="jump-latest-btn"
              onClick={() => scrollToLatest("smooth")}
            >
              <ArrowDown size={13} aria-hidden="true" />
              <span>Jump to latest</span>
            </button>
          )}
        </div>

        {/* Error banner if network fails */}
        {errorMsg && (
          <div className="error-banner" role="alert">
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <form
          className="composer"
          aria-busy={isLoading}
          onSubmit={(e) => {
            e.preventDefault();
            if (!isFinished && !isLoading) {
              onSubmitAnswer();
            }
          }}
        >
          <label htmlFor="learner-answer" className="sr-only">
            Explain your binary search reasoning
          </label>
          <textarea
            id="learner-answer"
            className="composer__textarea"
            rows={3}
            value={draft}
            disabled={isFinished || isLoading}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              isFinished
                ? "This run has ended. Select Start New Run above to practice again."
                : "Explain your thinking: start with initial low and high, list each middle index and value, explain how bounds update, and state the final index and count..."
            }
          />

          <div className="composer__footer">
            <div className="composer__solution-wrap">
              <button
                type="button"
                className="btn btn--secondary"
                disabled={isFinished || isLoading}
                onClick={onShowSolution}
              >
                <Eye size={15} aria-hidden="true" />
                <span>Show Solution</span>
              </button>
              <span className="composer__note">
                Stuck? Reveal the walkthrough anytime (ends this run).
              </span>
            </div>

            <div className="composer__submit-wrap">
              <span className="composer__hint">
                Enter to send · Shift+Enter for new line
              </span>
              <button
                type="submit"
                className="btn btn--primary"
                disabled={isFinished || isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 size={15} className="spin-icon" aria-hidden="true" />
                    <span>Thinking…</span>
                  </>
                ) : (
                  <>
                    <Send size={15} aria-hidden="true" />
                    <span>Send answer</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        <footer className="workspace-footer">
          Private session — your responses stay in memory for this run only and are never saved.
        </footer>
      </div>
    </section>
  );
}
