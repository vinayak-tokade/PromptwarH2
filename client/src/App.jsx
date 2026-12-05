import React, { useCallback, useEffect, useRef, useState } from "react";
import LandingPage from "./components/LandingPage.jsx";
import ReferenceColumn from "./components/ReferenceColumn.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TopBar from "./components/TopBar.jsx";
import TutorWorkspace from "./components/TutorWorkspace.jsx";
import { useTheme } from "./hooks/useTheme.js";

const INITIAL_META = {
  sessionId: null,
  turnsUsed: 0,
  maxTurns: 3,
  hintsUsed: 0,
  maxHints: 2,
  maxHintsAllowed: 2,
  clarificationUsed: 0,
  maxClarifications: 1,
  isFinished: false,
  mode: "fallback",
  fallbackReason: null,
  checklist: {
    initialBounds: false,
    midAndValues: false,
    boundaryUpdates: false,
    finalIndex: false,
    inspectedCount: false
  }
};

function getNormalizedRoute() {
  if (typeof window === "undefined") return "/";
  return window.location.pathname === "/tutor" ? "/tutor" : "/";
}

export default function App() {
  const { theme, mounted: themeMounted, toggleTheme } = useTheme();
  const [route, setRoute] = useState(getNormalizedRoute);
  const [learnerName, setLearnerName] = useState("Private Learner");

  const [course, setCourse] = useState("cs");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isConceptOpen, setIsConceptOpen] = useState(false);

  const [sessionId, setSessionId] = useState(null);
  const [meta, setMeta] = useState(INITIAL_META);
  const [messages, setMessages] = useState([]);
  const [summary, setSummary] = useState(null);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const referenceSectionRef = useRef(null);
  const inFlightRef = useRef(false);
  const initControllerRef = useRef(null);
  const msgSeqRef = useRef(0);

  const nextMsgId = (prefix) => {
    msgSeqRef.current += 1;
    return `${prefix}-${msgSeqRef.current}`;
  };

  useEffect(() => {
    const onPopState = () => {
      setRoute(getNormalizedRoute());
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const navigate = useCallback((nextPath) => {
    const normalized = nextPath === "/tutor" ? "/tutor" : "/";
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, "", normalized);
    }
    setRoute(normalized);
    window.scrollTo({ top: 0, behavior: "auto" });
  }, []);

  const initSession = useCallback(async (previousSessionId = null) => {
    initControllerRef.current?.abort();
    const controller = new AbortController();
    initControllerRef.current = controller;

    inFlightRef.current = false;
    setIsLoading(false);

    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ previousSessionId }),
        signal: controller.signal
      });
      if (!res.ok) throw new Error("Failed to start session");
      const data = await res.json();
      setSessionId(data.sessionId);
      setMeta(data.meta);
      setMessages([]);
      setSummary(null);
      setDraft("");
      setErrorMsg("");
    } catch (err) {
      if (err?.name === "AbortError") return;
      setErrorMsg(
        "Unable to reach the tutoring server. Please check that the backend is running."
      );
    }
  }, []);

  useEffect(() => {
    if (route === "/tutor" && !sessionId && !initControllerRef.current) {
      initSession();
    }
  }, [route, sessionId, initSession]);

  useEffect(() => {
    return () => {
      initControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape" && isMobileSidebarOpen) {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileSidebarOpen]);

  const sendTutorRequest = async ({ message, requestShowSolution = false }) => {
    if (inFlightRef.current || isLoading || meta.isFinished) return;

    inFlightRef.current = true;
    setErrorMsg("");
    setIsLoading(true);

    const trimmedMsg = typeof message === "string" ? message.trim() : "";
    const displayLearnerText = requestShowSolution
      ? "Show Solution"
      : trimmedMsg || "(empty submission)";

    const learnerMsgId = nextMsgId("learner");
    const savedDraft = draft;

    setMessages((prev) => [
      ...prev,
      { id: learnerMsgId, role: "learner", text: displayLearnerText }
    ]);

    if (!requestShowSolution) {
      setDraft("");
    }

    try {
      const res = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          message,
          requestShowSolution
        })
      });

      const data = await res.json();

      if (!res.ok && res.status !== 409) {
        throw new Error(data.error || "Tutor request failed");
      }

      if (data.meta?.sessionId) {
        setSessionId(data.meta.sessionId);
      }
      if (data.meta) {
        setMeta(data.meta);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId("tutor"),
          role: "tutor",
          text: data.tutor_message,
          action: data.action,
          evaluation: data.evaluation,
          mode: data.meta?.mode,
          fallbackReason: data.meta?.fallbackReason
        }
      ]);

      if (data.summary?.is_finished) {
        setSummary(data.summary);
      }
    } catch (err) {
      // Roll back optimistic learner message & restore draft on transport/server failure
      setMessages((prev) => prev.filter((m) => m.id !== learnerMsgId));
      if (!requestShowSolution) {
        setDraft(savedDraft);
      }
      setErrorMsg(err.message || "Something went wrong reaching the tutor.");
    } finally {
      inFlightRef.current = false;
      setIsLoading(false);
    }
  };

  const handleSubmitAnswer = () => {
    sendTutorRequest({ message: draft, requestShowSolution: false });
  };

  const handleShowSolution = () => {
    sendTutorRequest({ message: "Show Solution", requestShowSolution: true });
  };

  const handleStartNewRun = () => {
    initSession(sessionId);
  };

  const handleOpenReference = () => {
    setIsConceptOpen(true);
    referenceSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  const handleLaunchFromLanding = (displayName) => {
    setLearnerName(displayName || "Private Learner");
    navigate("/tutor");
    initSession(sessionId);
  };

  if (route === "/") {
    return (
      <LandingPage
        theme={theme}
        themeMounted={themeMounted}
        onToggleTheme={toggleTheme}
        onStartTutoring={handleLaunchFromLanding}
      />
    );
  }

  const courseLabel =
    course === "algos" ? "Algorithms & Data Structures" : "Computer Science";

  return (
    <div className="app-shell">
      <Sidebar
        course={course}
        onCourseChange={setCourse}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        learnerName={learnerName}
        onGoHome={() => navigate("/")}
      />

      <div className="app-main">
        <TopBar
          courseLabel={courseLabel}
          onOpenMenu={() => setIsMobileSidebarOpen(true)}
          onOpenReference={handleOpenReference}
          theme={theme}
          themeMounted={themeMounted}
          onToggleTheme={toggleTheme}
        />

        <main className="dashboard-grid">
          <ReferenceColumn
            sectionRef={referenceSectionRef}
            isConceptOpen={isConceptOpen}
            onToggleConcept={() => setIsConceptOpen((open) => !open)}
            checklist={meta.checklist}
            meta={meta}
          />

          <TutorWorkspace
            messages={messages}
            draft={draft}
            onDraftChange={setDraft}
            onSubmitAnswer={handleSubmitAnswer}
            onShowSolution={handleShowSolution}
            onStartNewRun={handleStartNewRun}
            isLoading={isLoading}
            meta={meta}
            summary={summary}
            errorMsg={errorMsg}
          />
        </main>
      </div>
    </div>
  );
}
