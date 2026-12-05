export const PROBLEM = {
  array: [3, 8, 12, 17, 23, 31, 38, 42, 56],
  target: 31,
  initialLow: 0,
  initialHigh: 8,
  finalIndex: 5,
  inspectedCount: 3,
  inspectedValues: [23, 38, 31]
};

export const LIMITS = {
  MAX_TURNS: 3,
  MAX_HINTS: 2,
  MAX_CLARIFICATIONS: 1
};

export const LABELS = {
  DEMONSTRATED: "Demonstrated Understanding",
  DEVELOPING: "Developing",
  GETTING_STARTED: "Getting Started"
};

export const WORKED_SOLUTION_STEPS = [
  "1. low = 0, high = 8; mid = 4; array[4] = 23. Since 31 > 23, set low = 5.",
  "2. low = 5, high = 8; mid = 6; array[6] = 38. Since 31 < 38, set high = 5.",
  "3. low = 5, high = 5; mid = 5; array[5] = 31.",
  "Final index: 5. Middle elements inspected: 3 (23, 38, 31)."
];

export const WORKED_SOLUTION_TEXT = WORKED_SOLUTION_STEPS.join("\n");

export const NEXT_STEP_NO_GAP =
  "Trace binary search on [1, 4, 7, 10, 13] for target 6 to practice handling a target that is not in the array.";

export const HINT_1_TEXT =
  "Start with the initial bounds low = 0 and high = 8. Calculate the first middle index using mid = floor((low + high) / 2), check the value at that index in the array, and compare it with 31 to decide which bound moves.";

export const HINT_2_TEXT =
  "After the first comparison (31 > 23), the search narrows to low = 5 and high = 8. Using those updated bounds, calculate the next middle index with mid = floor((low + high) / 2), inspect its value, and continue updating the bounds until you find 31.";

export const CLARIFY_TEXT =
  "Could you walk through your full trace? Please state your starting low and high bounds, each middle index and its value, how you updated the bounds after each comparison, the final index, and how many middle elements were inspected.";
