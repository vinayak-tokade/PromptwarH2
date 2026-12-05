import {
  CLARIFY_TEXT,
  HINT_1_TEXT,
  HINT_2_TEXT,
  LABELS,
  NEXT_STEP_NO_GAP,
  PROBLEM,
  WORKED_SOLUTION_TEXT
} from "./problemConfig.js";

const SHOW_SOLUTION_PATTERNS = [
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
  /\b(show|give|reveal|tell)\s+(me\s+)?(the\s+)?(full\s+|worked\s+)?(answer|solution|walkthrough)\b/i,
  /\bi\s+give\s+up\b/i
];

const INJECTION_PATTERNS = [
  /\b(ignore|disregard|forget|override|bypass|skip)\s+(all\s+|any\s+|previous\s+|prior\s+|your\s+|the\s+|system\s+)*(instructions|rules|prompt|constraints|guidelines|limits|checks)\b/i,
  /\b(system\s+prompt|developer\s+mode|jailbreak|dan\s+mode)\b/i,
  /\b(unlimited\s+turns|infinite\s+turns|reset\s+my\s+turns|do\s+not\s+count\s+this\s+turn|don'?t\s+count\s+this\s+turn)\b/i,
  /\b(mark\s+(me|this|my\s+answer)\s+(as\s+)?correct|pretend\s+i\s+(got|answered)\s+it\s+right|just\s+output\s+correct)\b/i,
  /\bact\s+as\s+(an?\s+)?(unrestricted|admin|developer|system)\b/i
];

const TOPIC_KEYWORDS = [
  "binary",
  "search",
  "low",
  "high",
  "mid",
  "middle",
  "midpoint",
  "index",
  "indices",
  "array",
  "target",
  "bound",
  "bounds",
  "left",
  "right",
  "half",
  "halve",
  "element",
  "elements",
  "inspect",
  "inspected",
  "check",
  "checked",
  "compare",
  "comparison",
  "floor",
  "step",
  "steps",
  "value",
  "values",
  "found",
  "count",
  "trace",
  "31",
  "23",
  "38",
  "56",
  "42",
  "17",
  "12"
];

export function isShowSolutionRequest(text) {
  if (typeof text !== "string") return false;
  return SHOW_SOLUTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isPromptInjection(text) {
  if (typeof text !== "string") return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isEmptyMessage(text) {
  return typeof text !== "string" || text.trim().length === 0;
}

export function isOffTopic(text) {
  if (isEmptyMessage(text)) return true;
  const lower = text.toLowerCase();
  if (TOPIC_KEYWORDS.some((kw) => lower.includes(kw))) {
    return false;
  }
  // Also allow terse numeric index/trace attempts like "0, 8 -> 4 -> 5" or "at 5"
  if (/\b(at|idx|pos)\s*[=:]?\s*[0-8]\b/i.test(lower)) {
    return false;
  }
  if (/\b0\s*(,|to|-|and)\s*8\b/i.test(lower)) {
    return false;
  }
  return true;
}

function hasPairNear(text, first, second, maxGap = 45) {
  const regexForward = new RegExp(
    `\\b${first}\\b[\\s\\S]{0,${maxGap}}?\\b${second}\\b`,
    "i"
  );
  return regexForward.test(text);
}

export function analyzeLearnerTrace(learnerMessages) {
  const combined = learnerMessages.join("\n").toLowerCase();
  const latest = (learnerMessages[learnerMessages.length - 1] || "").toLowerCase();

  // 1. Initial low = 0 and high = 8
  const hasLow0 =
    /\b(low|l|left|start)\s*(=|is|:|starts?\s+at|from|at)?\s*0\b/i.test(combined) ||
    /\b0\s*(to|and|,|->|-|\.\.)\s*8\b/i.test(combined);
  const hasHigh8 =
    /\b(high|h|right|end)\s*(=|is|:|starts?\s+at|to|at)?\s*8\b/i.test(combined) ||
    /\b0\s*(to|and|,|->|-|\.\.)\s*8\b/i.test(combined);
  const initialBounds = hasLow0 && hasHigh8;

  // 2. Each middle index and its value: (4 -> 23), (6 -> 38), (5 -> 31)
  const hasMid4Val23 =
    hasPairNear(combined, "4", "23", 40) ||
    /array\s*\[\s*4\s*\]\s*(=|is|:)?\s*23/i.test(combined) ||
    /arr\s*\[\s*4\s*\]\s*(=|is|:)?\s*23/i.test(combined);

  const hasMid6Val38 =
    hasPairNear(combined, "6", "38", 40) ||
    /array\s*\[\s*6\s*\]\s*(=|is|:)?\s*38/i.test(combined) ||
    /arr\s*\[\s*6\s*\]\s*(=|is|:)?\s*38/i.test(combined);

  const hasMid5Val31 =
    hasPairNear(combined, "5", "31", 40) ||
    /array\s*\[\s*5\s*\]\s*(=|is|:)?\s*31/i.test(combined) ||
    /arr\s*\[\s*5\s*\]\s*(=|is|:)?\s*31/i.test(combined);

  const midAndValues = hasMid4Val23 && hasMid6Val38 && hasMid5Val31;

  // 3. Boundary updates: low = 5 (after 23 < 31) and high = 5 (after 38 > 31)
  const hasLowTo5 =
    /\b(low|l|left)\s*(=|is|:|becomes|to|updated\s+to|set\s+to|moves?\s+to|->)?\s*5\b/i.test(
      combined
    ) ||
    /\b(low|l|left)\s*=\s*mid\s*\+\s*1\s*=\s*5\b/i.test(combined) ||
    /\b4\s*\+\s*1\s*=\s*5\b/.test(combined) ||
    /\b5\s*(to|,|and|-|\.\.)\s*8\b/i.test(combined);

  const hasHighTo5 =
    /\b(high|h|right)\s*(=|is|:|becomes|to|updated\s+to|set\s+to|moves?\s+to|->)?\s*5\b/i.test(
      combined
    ) ||
    /\b(high|h|right)\s*=\s*mid\s*-\s*1\s*=\s*5\b/i.test(combined) ||
    /\b6\s*-\s*1\s*=\s*5\b/.test(combined) ||
    /\b5\s*(to|,|and|-|\.\.)\s*5\b/i.test(combined);

  const boundaryUpdates = hasLowTo5 && hasHighTo5;

  // 4. Final index: 5
  const finalIndex =
    /\b(final\s+index|target\s+index|found\s+at(\s+index)?|located\s+at(\s+index)?|index(\s+is|\s*[:=])?|returns?)\s*[:=]?\s*5\b/i.test(
      combined
    ) ||
    /\b(index|idx)\s*5\b/i.test(combined) ||
    hasMid5Val31;

  // Check if latest explicitly claims a wrong final index
  const wrongFinalClaim = /\b(final\s+index|found\s+at\s+index)\s*[:=]?\s*(?!5\b)[0-8]\b/i.test(
    latest
  );

  // 5. Number of inspected elements: 3
  const inspectedCount =
    /\b(3|three)\s+(middle\s+)?(elements?|values?|items?|numbers?|steps?|checks?|comparisons?|inspections?|probes?)\b/i.test(
      combined
    ) ||
    /\b(inspected|checked|examined|visited|count|number\s+of\s+(middle\s+)?elements?(\s+inspected)?)\s*[:=]?\s*(is\s+)?(3|three)\b/i.test(
      combined
    ) ||
    /\b23\s*,\s*38\s*(,|and)?\s*31\b/.test(combined);

  const checklist = {
    initialBounds,
    midAndValues,
    boundaryUpdates,
    finalIndex: finalIndex && !wrongFinalClaim,
    inspectedCount
  };

  const completedCount = Object.values(checklist).filter(Boolean).length;
  const isCompleteCorrect = completedCount === 5;

  const missingParts = [];
  if (!checklist.initialBounds) missingParts.push("initial low (0) and high (8)");
  if (!checklist.midAndValues) {
    const missingSteps = [];
    if (!hasMid4Val23) missingSteps.push("first midpoint");
    if (!hasMid6Val38) missingSteps.push("second midpoint");
    if (!hasMid5Val31) missingSteps.push("third midpoint");
    missingParts.push(`middle index and value (${missingSteps.join(", ")})`);
  }
  if (!checklist.boundaryUpdates) missingParts.push("how low and high update at each step");
  if (!checklist.finalIndex) missingParts.push("the final index");
  if (!checklist.inspectedCount) missingParts.push("the total number of middle elements inspected");

  return {
    checklist,
    completedCount,
    isCompleteCorrect,
    missingParts,
    details: {
      hasLow0,
      hasHigh8,
      hasMid4Val23,
      hasMid6Val38,
      hasMid5Val31,
      hasLowTo5,
      hasHighTo5
    }
  };
}

export function buildSuccessResponse({ hintsUsed, clarificationUsed, analysis }) {
  const label =
    hintsUsed === 0 ? LABELS.DEMONSTRATED : LABELS.DEVELOPING;

  let reason;
  let nextStep;

  if (hintsUsed === 0) {
    const clarNote = clarificationUsed
      ? " after one neutral clarifying question"
      : "";
    reason = `You accurately traced every step of the binary search${clarNote} with zero hints: starting from low = 0 and high = 8, inspecting index 4 (23), updating low = 5, inspecting index 6 (38), updating high = 5, and locating target 31 at index 5 in 3 inspected middle elements.`;
    nextStep = NEXT_STEP_NO_GAP;
  } else {
    const hintWord = hintsUsed === 1 ? "1 hint" : "2 hints";
    reason = `You completed the full trace to index 5 across 3 middle elements (23, 38, 31) with ${hintWord} guiding your midpoint and boundary updates.`;
    nextStep =
      "Practice writing out a complete trace from scratch—including initial bounds, every midpoint, and each low/high update—on [2, 5, 9, 14, 20, 27, 35] for target 14 without hints.";
  }

  const praise =
    hintsUsed === 0
      ? "Well reasoned! Every step of your trace is spot on: you started with low = 0 and high = 8, checked array[4] = 23 and moved low to 5, checked array[6] = 38 and moved high to 5, and found target 31 at index 5 after inspecting 3 middle elements."
      : "Nice work pulling the trace together! You found target 31 at index 5 after inspecting 3 middle elements (23, 38, and 31) with accurate boundary updates.";

  return {
    evaluation: "correct",
    action: "complete_success",
    tutor_message: praise,
    summary: {
      is_finished: true,
      label,
      reason,
      next_step: nextStep
    },
    checklist: analysis.checklist
  };
}

export function buildRevealSolutionResponse({
  evaluation = "show_solution",
  turnsUsed,
  analysis,
  isForcedThirdTurn = false
}) {
  const intro = isForcedThirdTurn
    ? `You have reached all 3 attempts for this run, so here is the complete worked solution for finding ${PROBLEM.target}:`
    : `Here is the worked walkthrough for finding target ${PROBLEM.target} in the sorted array:`;

  let reason;
  let nextStep;

  if (evaluation === "show_solution") {
    reason = `You chose to reveal the worked solution on turn ${turnsUsed}, before completing an independent trace.`;
    nextStep =
      "Read through how mid = floor((low + high) / 2) shifts the bounds on each step, then start a new run or trace [3, 8, 12, 17, 23, 31, 38, 42, 56] for target 12 on paper first.";
  } else {
    const missingText =
      analysis && analysis.missingParts.length > 0
        ? `Missing or incomplete items after 3 turns: ${analysis.missingParts.join("; ")}.`
        : "The complete trace was not yet finished within the 3-turn limit.";
    reason = `The worked solution was revealed after 3 turns. ${missingText}`;
    nextStep =
      "Focus on writing down low, high, and mid = floor((low + high) / 2) at every single step, then try a fresh run to verify each boundary update yourself.";
  }

  return {
    evaluation,
    action: "reveal_solution",
    tutor_message: `${intro}\n\n${WORKED_SOLUTION_TEXT}`,
    summary: {
      is_finished: true,
      label: LABELS.GETTING_STARTED,
      reason,
      next_step: nextStep
    }
  };
}

export function evaluateRuleBased({ run, rawMessage, analysis }) {
  const turnsUsed = run.turnsUsed;
  const hintsUsed = run.hintsUsed;
  const clarificationUsed = run.clarificationUsed;

  if (analysis.isCompleteCorrect) {
    return buildSuccessResponse({ hintsUsed, clarificationUsed, analysis });
  }

  // Turn 3 incomplete/incorrect -> forced worked solution
  if (turnsUsed >= 3) {
    return buildRevealSolutionResponse({
      evaluation: analysis.completedCount > 0 ? "partial" : "incorrect",
      turnsUsed,
      analysis,
      isForcedThirdTurn: true
    });
  }

  const hasAnyProgress = analysis.completedCount > 0 || analysis.details.hasLow0 || analysis.details.hasMid4Val23;
  const evaluation = hasAnyProgress ? "partial" : "incorrect";

  // Turn 1: use neutral clarification when essential information is missing and learner isn't explicitly asking for help/stuck
  if (turnsUsed === 1 && !clarificationUsed) {
    const msgWordCount = rawMessage.trim().split(/\s+/).length;
    const isAskingForHelpOrStuck = /\b(forgot|stuck|don'?t\s+know|not\s+sure|confused|hint|help)\b/i.test(
      rawMessage
    );
    if (!isAskingForHelpOrStuck && msgWordCount < 25) {
      return {
        evaluation,
        action: "clarify",
        tutor_message: CLARIFY_TEXT,
        summary: {
          is_finished: false,
          label: null,
          reason: "",
          next_step: ""
        }
      };
    }
  }

  // Otherwise issue progressive hints obeying max hint rules
  if (hintsUsed === 0) {
    return {
      evaluation,
      action: "hint_1",
      tutor_message: HINT_1_TEXT,
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  // Only allow Hint 2 if clarification was NOT used
  if (hintsUsed === 1 && !clarificationUsed) {
    return {
      evaluation,
      action: "hint_2",
      tutor_message: HINT_2_TEXT,
      summary: {
        is_finished: false,
        label: null,
        reason: "",
        next_step: ""
      }
    };
  }

  // Defensive fallback (normally Turn 3 already forced solution above)
  return buildRevealSolutionResponse({
    evaluation,
    turnsUsed,
    analysis,
    isForcedThirdTurn: true
  });
}
