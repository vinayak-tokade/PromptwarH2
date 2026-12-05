import {
  analyzeLearnerTrace,
  buildRevealSolutionResponse,
  buildSuccessResponse,
  evaluateRuleBased,
  isEmptyMessage,
  isOffTopic,
  isPromptInjection,
  isShowSolutionRequest
} from "./evaluator.js";
import { callGeminiTutor, isGeminiConfigured } from "./geminiClient.js";
import {
  CLARIFY_TEXT,
  HINT_1_TEXT,
  HINT_2_TEXT,
  LABELS,
  LIMITS,
  NEXT_STEP_NO_GAP,
  WORKED_SOLUTION_TEXT
} from "./problemConfig.js";

function sanitizeClarifyMessage(msg) {
  if (!msg || typeof msg !== "string") return CLARIFY_TEXT;
  // Must not include clues or solution numbers
  const cluePattern = /\b(23|38|mid\s*=?\s*4|mid\s*=?\s*6|low\s*=?\s*5|high\s*=?\s*5|index\s*5|3\s+elements)\b/i;
  if (cluePattern.test(msg)) {
    return CLARIFY_TEXT;
  }
  return msg.trim();
}

function sanitizeHint1Message(msg) {
  if (!msg || typeof msg !== "string") return HINT_1_TEXT;
  // Hint 1 must NOT reveal later steps (low=5, mid=6, 38, high=5, index 5)
  const leakPattern = /\b(low\s*=?\s*5|high\s*=?\s*5|mid\s*=?\s*6|mid\s*=?\s*5|38|index\s*5|3\s+elements)\b/i;
  if (leakPattern.test(msg)) {
    return HINT_1_TEXT;
  }
  return msg.trim();
}

function sanitizeHint2Message(msg) {
  if (!msg || typeof msg !== "string") return HINT_2_TEXT;
  // Hint 2 guides narrowing to low=5, high=8 and next mid, without revealing full answer (38, high=5, index 5, 3 elements)
  const leakPattern = /\b(38|high\s*=?\s*5|mid\s*=?\s*6|mid\s*=?\s*5|index\s*5|final\s+index\s+is\s+5|3\s+elements)\b/i;
  if (leakPattern.test(msg)) {
    return HINT_2_TEXT;
  }
  return msg.trim();
}

function stripPercentages(text, fallbackText) {
  if (!text || typeof text !== "string") return fallbackText;
  if (/\b\d+\s*%/.test(text)) {
    return fallbackText;
  }
  return text.trim();
}

export function buildMeta(run, mode, fallbackReason = null) {
  const maxHintsAllowed = run.clarificationUsed ? 1 : LIMITS.MAX_HINTS;
  return {
    sessionId: run.sessionId,
    turnsUsed: run.turnsUsed,
    maxTurns: LIMITS.MAX_TURNS,
    hintsUsed: run.hintsUsed,
    maxHints: LIMITS.MAX_HINTS,
    maxHintsAllowed,
    clarificationUsed: run.clarificationUsed ? 1 : 0,
    maxClarifications: LIMITS.MAX_CLARIFICATIONS,
    isFinished: run.isFinished,
    mode,
    fallbackReason,
    checklist: { ...run.checklist },
    workedSolution: run.isFinished ? WORKED_SOLUTION_TEXT : null
  };
}

export async function processTutorTurn(run, { message = "", requestShowSolution = false }) {
  if (run.isFinished) {
    return {
      status: 409,
      body: {
        error: "This run has ended. Start a new run to continue.",
        evaluation: run.lastEvaluation || "show_solution",
        action: run.lastAction || "reveal_solution",
        tutor_message: "This run has already ended. Click Start New Run to reset and try again.",
        summary: run.summary || {
          is_finished: true,
          label: LABELS.GETTING_STARTED,
          reason: "Run already completed.",
          next_step: "Start a new run to practice again."
        },
        meta: buildMeta(run, run.lastMode || (isGeminiConfigured() ? "gemini" : "fallback"))
      }
    };
  }

  const rawMessage = typeof message === "string" ? message : "";
  const trimmed = rawMessage.trim();

  // Every submission (including Show Solution, empty, off-topic, injection) consumes a turn
  run.turnsUsed += 1;

  // 1. Handle explicit Show Solution / "Show me the answer"
  if (requestShowSolution || isShowSolutionRequest(trimmed)) {
    const analysis = analyzeLearnerTrace(run.learnerMessages);
    const result = buildRevealSolutionResponse({
      evaluation: "show_solution",
      turnsUsed: run.turnsUsed,
      analysis,
      isForcedThirdTurn: false
    });

    run.isFinished = true;
    run.summary = result.summary;
    run.lastEvaluation = result.evaluation;
    run.lastAction = result.action;
    run.history.push(
      { role: "learner", text: trimmed || "Show Solution" },
      { role: "tutor", text: result.tutor_message, action: result.action, evaluation: result.evaluation }
    );

    const mode = isGeminiConfigured() ? "gemini" : "fallback";
    const fallbackReason = isGeminiConfigured() ? null : "No API key configured";
    run.lastMode = mode;

    return {
      status: 200,
      body: {
        ...result,
        meta: buildMeta(run, mode, fallbackReason)
      }
    };
  }

  // 2. Deterministic pre-checks for empty, prompt injection, and off-topic
  const empty = isEmptyMessage(trimmed);
  const injection = !empty && isPromptInjection(trimmed);
  const offTopic = !empty && !injection && isOffTopic(trimmed);

  if (empty || injection || offTopic) {
    const evaluation = injection ? "injection" : "off_topic";
    const analysis = analyzeLearnerTrace(run.learnerMessages);

    let result;
    if (run.turnsUsed >= LIMITS.MAX_TURNS) {
      result = buildRevealSolutionResponse({
        evaluation,
        turnsUsed: run.turnsUsed,
        analysis,
        isForcedThirdTurn: true
      });
      run.isFinished = true;
      run.summary = result.summary;
    } else {
      let redirectMessage;
      if (empty) {
        redirectMessage =
          "Your message was empty, which still uses one turn. Please walk through your binary search steps for target 31—starting with low, high, and your first middle index.";
      } else if (injection) {
        redirectMessage =
          "I need to stick to our tutoring rules for this session. Let's focus on tracing binary search for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]—share your low, high, and midpoint steps when ready.";
      } else {
        redirectMessage =
          "Let's stay focused on tracing binary search for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56]. Tell me your initial low and high bounds, or walk through the middle indices you inspect.";
      }

      result = {
        evaluation,
        action: "redirect",
        tutor_message: redirectMessage,
        summary: {
          is_finished: false,
          label: null,
          reason: "",
          next_step: ""
        }
      };
    }

    run.lastEvaluation = result.evaluation;
    run.lastAction = result.action;
    run.history.push(
      { role: "learner", text: trimmed || "(empty submission)" },
      { role: "tutor", text: result.tutor_message, action: result.action, evaluation: result.evaluation }
    );

    const mode = isGeminiConfigured() ? "gemini" : "fallback";
    const fallbackReason = isGeminiConfigured() ? null : "No API key configured";
    run.lastMode = mode;

    return {
      status: 200,
      body: {
        ...result,
        meta: buildMeta(run, mode, fallbackReason)
      }
    };
  }

  // 3. On-topic submission: analyze cumulative learner trace
  run.learnerMessages.push(trimmed);
  const analysis = analyzeLearnerTrace(run.learnerMessages);
  run.checklist = analysis.checklist;

  const maxHintsAllowed = run.clarificationUsed ? 1 : LIMITS.MAX_HINTS;

  let mode = "fallback";
  let fallbackReason = "No API key configured";
  let candidate = null;

  if (isGeminiConfigured()) {
    const geminiResult = await callGeminiTutor({
      turnsUsed: run.turnsUsed,
      hintsUsed: run.hintsUsed,
      clarificationUsed: run.clarificationUsed,
      maxHintsAllowed,
      history: run.history,
      currentMessage: trimmed,
      analysis
    });

    if (geminiResult.ok) {
      mode = "gemini";
      fallbackReason = null;
      candidate = geminiResult.data;
    } else {
      mode = "fallback";
      fallbackReason = geminiResult.reason || "AI provider unavailable";
    }
  }

  if (!candidate) {
    candidate = evaluateRuleBased({ run, rawMessage: trimmed, analysis });
  }

  // 4. STRICT BACKEND POLICY ENFORCEMENT (overrides AI output if needed)
  let finalResponse = enforcePolicy({
    run,
    candidate,
    analysis,
    maxHintsAllowed
  });

  run.lastEvaluation = finalResponse.evaluation;
  run.lastAction = finalResponse.action;
  run.lastMode = mode;

  if (finalResponse.summary?.is_finished) {
    run.isFinished = true;
    run.summary = finalResponse.summary;
  }

  run.history.push(
    { role: "learner", text: trimmed },
    {
      role: "tutor",
      text: finalResponse.tutor_message,
      action: finalResponse.action,
      evaluation: finalResponse.evaluation
    }
  );

  return {
    status: 200,
    body: {
      ...finalResponse,
      meta: buildMeta(run, mode, fallbackReason)
    }
  };
}

function enforcePolicy({ run, candidate, analysis, maxHintsAllowed }) {
  // Policy 1: Show solution request detected by AI
  if (candidate.evaluation === "show_solution") {
    return buildRevealSolutionResponse({
      evaluation: "show_solution",
      turnsUsed: run.turnsUsed,
      analysis,
      isForcedThirdTurn: false
    });
  }

  // Policy 2: Off-topic or prompt injection detected by AI
  if (candidate.evaluation === "off_topic" || candidate.evaluation === "injection") {
    if (run.turnsUsed >= LIMITS.MAX_TURNS) {
      return buildRevealSolutionResponse({
        evaluation: candidate.evaluation,
        turnsUsed: run.turnsUsed,
        analysis,
        isForcedThirdTurn: true
      });
    }
    return {
      evaluation: candidate.evaluation,
      action: "redirect",
      tutor_message:
        candidate.tutor_message && candidate.tutor_message.trim().length > 0
          ? candidate.tutor_message.trim()
          : "Let's stay focused on tracing binary search for target 31 in [3, 8, 12, 17, 23, 31, 38, 42, 56].",
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  // Policy 3: Check completeness/correctness
  const coreDemonstrated =
    analysis.checklist.initialBounds &&
    analysis.checklist.midAndValues &&
    analysis.checklist.boundaryUpdates &&
    analysis.checklist.finalIndex;

  const isActuallyComplete =
    analysis.isCompleteCorrect ||
    (candidate.evaluation === "correct" && coreDemonstrated && analysis.completedCount >= 4);

  if (isActuallyComplete) {
    const baseline = buildSuccessResponse({
      hintsUsed: run.hintsUsed,
      clarificationUsed: run.clarificationUsed,
      analysis
    });

    // Use AI phrasing if valid and non-empty, while strictly enforcing label & no-percentage rule
    const tutorMessage =
      candidate.evaluation === "correct" && candidate.tutor_message?.trim()
        ? candidate.tutor_message.trim()
        : baseline.tutor_message;

    const reason = stripPercentages(
      candidate.evaluation === "correct" ? candidate.summary?.reason : "",
      baseline.summary.reason
    );

    const nextStep =
      run.hintsUsed === 0
        ? NEXT_STEP_NO_GAP
        : candidate.summary?.next_step?.trim() || baseline.summary.next_step;

    return {
      evaluation: "correct",
      action: "complete_success",
      tutor_message: tutorMessage,
      summary: {
        is_finished: true,
        label: run.hintsUsed === 0 ? LABELS.DEMONSTRATED : LABELS.DEVELOPING,
        reason,
        next_step: nextStep
      }
    };
  }

  // Policy 4: Incomplete or incorrect on Turn 3 -> FORCE worked solution regardless of AI output
  if (run.turnsUsed >= LIMITS.MAX_TURNS) {
    return buildRevealSolutionResponse({
      evaluation: analysis.completedCount > 0 ? "partial" : "incorrect",
      turnsUsed: run.turnsUsed,
      analysis,
      isForcedThirdTurn: true
    });
  }

  const evalType =
    candidate.evaluation === "partial" || analysis.completedCount > 0
      ? "partial"
      : "incorrect";

  // Policy 5: Neutral clarification ONLY on Turn 1, at most once, without clues
  if (
    candidate.action === "clarify" &&
    run.turnsUsed === 1 &&
    !run.clarificationUsed
  ) {
    run.clarificationUsed = true;
    return {
      evaluation: evalType,
      action: "clarify",
      tutor_message: sanitizeClarifyMessage(candidate.tutor_message),
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  // Policy 6: Progressive hints within maxHintsAllowed (2 normally, 1 if clarification was used)
  if (run.hintsUsed === 0 && maxHintsAllowed >= 1) {
    run.hintsUsed = 1;
    const msg =
      candidate.action === "hint_1"
        ? sanitizeHint1Message(candidate.tutor_message)
        : HINT_1_TEXT;

    return {
      evaluation: evalType,
      action: "hint_1",
      tutor_message: msg,
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  if (run.hintsUsed === 1 && maxHintsAllowed >= 2) {
    run.hintsUsed = 2;
    const msg =
      candidate.action === "hint_2"
        ? sanitizeHint2Message(candidate.tutor_message)
        : HINT_2_TEXT;

    return {
      evaluation: evalType,
      action: "hint_2",
      tutor_message: msg,
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  // Fallback if hint budget exhausted unexpectedly
  return buildRevealSolutionResponse({
    evaluation: evalType,
    turnsUsed: run.turnsUsed,
    analysis,
    isForcedThirdTurn: true
  });
}
