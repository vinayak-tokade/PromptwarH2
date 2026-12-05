import React from "react";
import { Check, ChevronDown, Circle, Target } from "lucide-react";

const ARRAY_VALUES = [3, 8, 12, 17, 23, 31, 38, 42, 56];
const TARGET_VALUE = 31;

const CHECKLIST_ITEMS = [
  { key: "initialBounds", label: "Initial low and high" },
  { key: "midAndValues", label: "Every mid and value" },
  { key: "boundaryUpdates", label: "Boundary updates" },
  { key: "finalIndex", label: "Final index" },
  { key: "inspectedCount", label: "Number of inspected elements" }
];

function ProgressMarks({ used, total, tone = "green" }) {
  return (
    <span className="progress-marks" aria-hidden="true">
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`progress-mark ${
            idx < used ? `progress-mark--filled-${tone}` : ""
          }`}
        />
      ))}
    </span>
  );
}

export default function ReferenceColumn({
  sectionRef,
  isConceptOpen,
  onToggleConcept,
  checklist,
  meta
}) {
  const turnsUsed = meta?.turnsUsed ?? 0;
  const maxTurns = meta?.maxTurns ?? 3;
  const hintsUsed = meta?.hintsUsed ?? 0;
  const maxHints = meta?.maxHints ?? 2;
  const clarificationUsed = meta?.clarificationUsed ?? 0;
  const maxClarifications = meta?.maxClarifications ?? 1;
  const isFinished = Boolean(meta?.isFinished);

  const turnsStatus = isFinished
    ? "Complete"
    : turnsUsed === 0
      ? "Ready"
      : `${maxTurns - turnsUsed} left`;

  const hintsStatus =
    clarificationUsed >= 1
      ? hintsUsed >= 1
        ? "Max 1 after clarify"
        : "1 max after clarify"
      : hintsUsed >= maxHints
        ? "All used"
        : "Available";

  const clarifyStatus = clarificationUsed >= 1 ? "Used" : turnsUsed >= 1 ? "Turn 1 only" : "Available";

  return (
    <section
      ref={sectionRef}
      className="reference-col"
      aria-labelledby="lesson-title"
    >
      <div className="lesson-header">
        <h1 id="lesson-title" className="lesson-header__title">
          Binary search
        </h1>
        <p className="lesson-header__subtitle">
          Think it through. Don’t just memorize it.
        </p>
      </div>

      {/* Collapsible Concept Card */}
      <div className="card concept-card">
        <button
          type="button"
          className="accordion-trigger"
          aria-expanded={isConceptOpen}
          aria-controls="concept-panel"
          onClick={onToggleConcept}
        >
          <span className="accordion-trigger__title">The concept</span>
          <span className="accordion-trigger__meta">
            <span>{isConceptOpen ? "Hide formula" : "Show formula"}</span>
            <ChevronDown
              size={16}
              className={`accordion-trigger__icon ${
                isConceptOpen ? "accordion-trigger__icon--open" : ""
              }`}
              aria-hidden="true"
            />
          </span>
        </button>

        <div
          id="concept-panel"
          className={`accordion-content ${
            isConceptOpen ? "accordion-content--open" : ""
          }`}
        >
          <div className="accordion-content__inner">
            <div className="concept-code" role="region" aria-label="Binary search formula">
              <code>mid = floor((low + high) / 2)</code>
              <code>low = mid + 1 (target is higher)</code>
              <code>high = mid - 1 (target is lower)</code>
              <code className="concept-code__complexity">
                Time: O(log n), Space: O(1)
              </code>
            </div>
          </div>
        </div>
      </div>

      {/* Always-visible Your Problem Card */}
      <div className="card problem-card">
        <div className="card__header">
          <h2 className="card__title">Your problem</h2>
          <span className="target-badge">
            <Target size={13} aria-hidden="true" />
            <span>Find the target = 31.</span>
          </span>
        </div>

        <div
          className="array-grid"
          role="list"
          aria-label="Sorted array of 9 integers from index 0 to 8"
        >
          {ARRAY_VALUES.map((val, idx) => {
            const isTarget = val === TARGET_VALUE;
            return (
              <div
                key={idx}
                role="listitem"
                className={`array-cell ${isTarget ? "array-cell--target" : ""}`}
                aria-label={`Index ${idx}, value ${val}${isTarget ? ", target value" : ""}`}
              >
                <div className="array-cell__tile">
                  <span className="array-cell__value">{val}</span>
                  {isTarget && (
                    <span className="array-cell__tag">Target</span>
                  )}
                </div>
                <span className="array-cell__index">{idx}</span>
              </div>
            );
          })}
        </div>

        <div className="checklist-block">
          <div className="checklist-block__title">Include in your explanation</div>
          <ul className="checklist">
            {CHECKLIST_ITEMS.map((item) => {
              const done = Boolean(checklist?.[item.key]);
              return (
                <li
                  key={item.key}
                  className={`checklist__item ${done ? "checklist__item--done" : ""}`}
                >
                  <span className="checklist__icon" aria-hidden="true">
                    {done ? <Check size={12} strokeWidth={2.5} /> : <Circle size={10} />}
                  </span>
                  <span className="checklist__text">{item.label}</span>
                  <span className="checklist__status">
                    {done ? "Covered" : "Pending"}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Your Progress Card */}
      <div className="card progress-card">
        <div className="card__header">
          <h2 className="card__title">Your progress</h2>
          <span className={`status-pill ${isFinished ? "status-pill--done" : "status-pill--active"}`}>
            {isFinished ? "Run ended" : "Active run"}
          </span>
        </div>

        <div className="progress-rows">
          <div className="progress-row">
            <div className="progress-row__left">
              <span className="progress-row__label">
                Turns Used <strong>{turnsUsed}/{maxTurns}</strong>
              </span>
              <ProgressMarks used={turnsUsed} total={maxTurns} tone="green" />
            </div>
            <span className="counter-pill">{turnsStatus}</span>
          </div>

          <div className="progress-row">
            <div className="progress-row__left">
              <span className="progress-row__label">
                Hints Used <strong>{hintsUsed}/{maxHints}</strong>
              </span>
              <ProgressMarks used={hintsUsed} total={maxHints} tone="amber" />
            </div>
            <span className="counter-pill">{hintsStatus}</span>
          </div>

          <div className="progress-row">
            <div className="progress-row__left">
              <span className="progress-row__label">
                Neutral Clarification <strong>{clarificationUsed}/{maxClarifications}</strong>
              </span>
              <ProgressMarks
                used={clarificationUsed}
                total={maxClarifications}
                tone="slate"
              />
            </div>
            <span className="counter-pill">{clarifyStatus}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
