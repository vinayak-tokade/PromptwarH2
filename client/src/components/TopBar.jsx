import React from "react";
import { BookMarked, Lock, Menu, Moon, Sun } from "lucide-react";

export default function TopBar({
  courseLabel,
  onOpenMenu,
  onOpenReference,
  theme,
  themeMounted,
  onToggleTheme
}) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn topbar__menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} aria-hidden="true" />
        </button>

        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <span className="breadcrumbs__item">{courseLabel}</span>
          <span className="breadcrumbs__sep" aria-hidden="true">/</span>
          <span className="breadcrumbs__item">Today’s Session</span>
          <span className="breadcrumbs__sep" aria-hidden="true">/</span>
          <span className="breadcrumbs__current">Binary Search</span>
        </nav>
      </div>

      <div className="topbar__right">
        <span className="status-pill status-pill--private">
          <Lock size={12} aria-hidden="true" />
          <span>Private session</span>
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
              <span className="theme-toggle-btn__text">Light</span>
            </>
          ) : (
            <>
              <Moon size={14} aria-hidden="true" />
              <span className="theme-toggle-btn__text">Dark</span>
            </>
          )}
        </button>
        <button
          type="button"
          className="btn btn--secondary btn--sm"
          onClick={onOpenReference}
        >
          <BookMarked size={14} aria-hidden="true" />
          <span>Reference</span>
        </button>
      </div>
    </header>
  );
}
