import React from "react";
import { BookOpen, CheckCircle2, ChevronDown, Lock, Sparkles, X } from "lucide-react";

const COURSES = [
  { id: "cs", label: "Computer Science" },
  { id: "algos", label: "Algorithms & Data Structures" }
];

const SESSION_TOPICS = [
  { id: "binary-search", title: "Binary Search", subtitle: "Trace & reason", active: true },
  { id: "two-pointers", title: "Two Pointers", subtitle: "Coming soon", active: false },
  { id: "merge-sort", title: "Merge Sort", subtitle: "Coming soon", active: false }
];

export default function Sidebar({
  course,
  onCourseChange,
  isMobileOpen,
  onCloseMobile,
  learnerName = "Private Learner",
  onGoHome
}) {
  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar ${isMobileOpen ? "sidebar--open" : ""}`}
        aria-label="Course navigation"
      >
        <div className="sidebar__top">
          <div className="sidebar__brand-row">
            <button
              type="button"
              className="brand brand--btn"
              onClick={() => {
                onCloseMobile();
                onGoHome?.();
              }}
              aria-label="Back to Index home page"
            >
              <span className="brand__wordmark">
                index<span className="brand__dot">.</span>
              </span>
              <span className="brand__tagline">Think it through</span>
            </button>
            <button
              type="button"
              className="icon-btn sidebar__close-btn"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="sidebar__section">
            <label htmlFor="course-selector" className="sidebar__label">
              Course
            </label>
            <div className="select-wrap">
              <BookOpen size={15} className="select-wrap__icon" aria-hidden="true" />
              <select
                id="course-selector"
                className="course-select"
                value={course}
                onChange={(e) => onCourseChange(e.target.value)}
              >
                {COURSES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="select-wrap__chevron" aria-hidden="true" />
            </div>
          </div>

          <div className="sidebar__section">
            <div className="sidebar__label">Today’s Session</div>
            <ul className="session-list">
              {SESSION_TOPICS.map((topic) => (
                <li key={topic.id}>
                  {topic.active ? (
                    <div className="session-item session-item--active" aria-current="page">
                      <CheckCircle2 size={15} className="session-item__icon" aria-hidden="true" />
                      <div className="session-item__text">
                        <span className="session-item__title">{topic.title}</span>
                        <span className="session-item__sub">{topic.subtitle}</span>
                      </div>
                      <span className="session-item__pill">Active</span>
                    </div>
                  ) : (
                    <div className="session-item session-item--upcoming" aria-disabled="true">
                      <span className="session-item__bullet" aria-hidden="true" />
                      <div className="session-item__text">
                        <span className="session-item__title">{topic.title}</span>
                        <span className="session-item__sub">{topic.subtitle}</span>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="sidebar__bottom">
          <div className="encouragement-card">
            <div className="encouragement-card__header">
              <Sparkles size={14} aria-hidden="true" />
              <span>Learning approach</span>
            </div>
            <p className="encouragement-card__body">
              Explaining why bounds move matters more than jumping to the answer. Take up to three thoughtful turns.
            </p>
          </div>

          <div className="learner-row" title="Private session with no login or tracking">
            <div className="learner-row__avatar" aria-hidden="true">
              <Lock size={14} />
            </div>
            <div className="learner-row__info">
              <span className="learner-row__name">{learnerName}</span>
              <span className="learner-row__meta">No account required</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
