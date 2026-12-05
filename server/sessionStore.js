import crypto from "node:crypto";

const MAX_SESSIONS = 500;
const SESSION_TTL_MS = 2 * 60 * 60 * 1000;

const sessions = new Map();

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.updatedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
  while (sessions.size > MAX_SESSIONS) {
    const oldestKey = sessions.keys().next().value;
    if (!oldestKey) break;
    sessions.delete(oldestKey);
  }
}

export function createNewRun(requestedSessionId) {
  pruneExpiredSessions();
  const sessionId =
    typeof requestedSessionId === "string" && requestedSessionId.trim().length > 0
      ? requestedSessionId.trim().slice(0, 80)
      : crypto.randomUUID();

  const run = {
    sessionId,
    turnsUsed: 0,
    hintsUsed: 0,
    clarificationUsed: false,
    isFinished: false,
    history: [],
    learnerMessages: [],
    checklist: {
      initialBounds: false,
      midAndValues: false,
      boundaryUpdates: false,
      finalIndex: false,
      inspectedCount: false
    },
    summary: null,
    updatedAt: Date.now()
  };

  sessions.set(sessionId, run);
  return run;
}

export function getOrCreateRun(sessionId) {
  pruneExpiredSessions();
  if (typeof sessionId === "string" && sessions.has(sessionId.trim())) {
    const run = sessions.get(sessionId.trim());
    run.updatedAt = Date.now();
    return run;
  }
  return createNewRun(sessionId);
}

export function resetRun(sessionId) {
  if (typeof sessionId === "string" && sessionId.trim()) {
    sessions.delete(sessionId.trim());
  }
  return createNewRun();
}
