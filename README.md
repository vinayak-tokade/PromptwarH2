# Index — The AI Learning Companion (Teach, Don’t Tell)

## Project Description

**Index — Teach, Don’t Tell** is a calm, production-ready full-stack AI learning companion that teaches binary search by guiding learners through their own reasoning rather than handing out immediate answers. Built with React, Vite, Node.js, and Express, the application pairs a frictionless landing and instant-launch screen (`/`) with a focused two-column tutoring workspace (`/tutor`). Learners trace target `31` across the sorted array `[3, 8, 12, 17, 23, 31, 38, 42, 56]`—explaining initial bounds, midpoint calculations, boundary updates, final index, and inspected element count. A deterministic server-side state machine strictly enforces a three-turn limit, up to one clue-free neutral clarification on turn one, and at most two progressive hints before revealing a worked solution. When `GEMINI_API_KEY` is configured on the server, Gemini (`gemini-2.5-flash`) generates adaptive JSON feedback under hard backend policy guards; when unavailable or quota-limited, a clearly labeled rule-based fallback tutor takes over seamlessly without requiring login or storing personal data.

---

## Architecture & State Design

- **Routes:**
  - `/` (`LandingPage.jsx`): Split-panel entry with Socratic preview card, Dark/Light theme toggle, `Log in` / `Sign up` ephemeral guest pass, and instant **Start Tutoring Now (No Login Required)** CTA.
  - `/tutor`: Two-column learning dashboard with collapsible navigation sidebar, top breadcrumb/theme bar, left Reference column (concept formula accordion, 9-tile array visualizer, live checklist, progress counters), and right Tutoring Workspace.
- **Server-Side State Machine (`server/tutorEngine.js`, `server/evaluator.js`, `server/sessionStore.js`):**
  - Ephemeral in-memory run store keyed by `sessionId`.
  - Pre-checks catch `"Show Solution"` / `"Show me the answer"`, empty/whitespace submissions, off-topic messages, and prompt-injection attempts deterministically before AI calls.
  - `enforcePolicy` validates Gemini JSON responses against turn limits (`3`), hint limits (`2`, or `1` after clarification), clue-leak prevention, Turn 3 auto-reveal, and exact summary labels (`Demonstrated Understanding`, `Developing`, `Getting Started`).

---

## UI Polish & Zero-Bug Engineering Notes

- **Zero-Flash Theme Initialization:** Inline `<script>` in `client/index.html` sets `data-theme="light" | "dark"` before React mounts, paired with a mounted guard in `useTheme.js`.
- **Dual-Theme Contrast:** Dedicated Light and Dark CSS variables ensure WCAG-friendly contrast across all badges (`Hint 1`, `Hint 2`, `Neutral clarification`, `Guided redirect`, `Demonstrated Understanding`, `Developing`, `Getting Started`), borders, inputs, placeholders, and scrollbars.
- **Smart Auto-Scroll & Double-Submit Lock:** Automatically scrolls smoothly to newly submitted messages and replies unless the learner manually scrolled upward (`Jump to latest` pill appears instead). An `inFlightRef` lock + disabled `Thinking…` button prevent duplicate turns.
- **Responsive Without Horizontal Scroll:** Clean layout at `375px` mobile, `768px` tablet, and `1440px` desktop with a slide-over sidebar drawer and responsive 9-tile array grid.

---

## Setup Instructions

1. **Install dependencies:**

   ```bash
   cd index-tutor
   npm install
   ```

2. **Configure environment variables (optional):**

   ```bash
   cp .env.example .env
   ```

   Set `GEMINI_API_KEY` in `.env` for live Gemini tutoring, or leave it blank to use the built-in rule-based fallback tutor.

3. **Run in development mode:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173`.

4. **Build and run in production:**

   ```bash
   npm run build
   npm start
   ```

5. **Run automated tests:**

   ```bash
   npm test
   ```

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3001` | Port for the Express API server. |
| `GEMINI_API_KEY` | No | *(empty)* | Server-only Google Gemini API key. Never expose in frontend code or use `VITE_`. |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Gemini model used when `GEMINI_API_KEY` is configured. |
