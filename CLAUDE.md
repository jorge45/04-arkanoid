# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Playable Arkanoid game built with plain HTML, CSS, and JavaScript (zero dependencies, no build
tooling). Implemented so far: MVP gameplay (SPEC 01), brick destruction animations + screen shake
(SPEC 02), and collision sound effects (SPEC 03). See `specs/` for the authoritative history of what
was built and why.

- `index.html` — game skeleton (`#game` container, screen overlays).
- `style.css` — layout, paddle/ball/brick positioning, screen overlays, animations (`@keyframes`).
- `script.js` — game state, loop (`requestAnimationFrame`), input, collisions, scoring, audio.
- `sounds/` — `ball-bounce.mp3`, `break-sound.mp3`.

## Constraints

- No dependencies: do not introduce npm packages, bundlers, or frameworks. Everything runs directly
  in the browser from static HTML/CSS/JS files.
- No build step and no automated test runner — verify changes manually by opening `index.html` in a
  browser (or via the `/run` skill). If you add tooling later, document the commands here.
- Rendering is DOM/CSS based (`position: absolute` / `transform`), not `<canvas>` — this was an
  explicit decision in SPEC 01 and should hold unless a future spec revisits it.

## Spec-driven development

This project follows a spec-driven workflow: every feature is designed as a spec file before (or
alongside) implementation, under `specs/`.

- `specs/.spec-config.yml` — workflow config. `AutoCreateBranch: true` means `/spec-impl` creates and
  switches to a `spec-NN-slug` branch automatically instead of prompting.
- `specs/NN-slug.md` — one file per feature, numbered sequentially (`01-mvp-arkanoid.md`,
  `02-brick-destruction-animation.md`, `03-collision-sound-effects.md`, ...). Each spec is
  self-contained and follows this structure:
  1. **Header** — `Status` (e.g. `aprobado`, `Implementado`), `Depends on` (prior specs), `Date`,
     `Objective` (one sentence).
  2. **Scope** — explicit `In:` and `Out of scope (for future specs):` bullet lists.
  3. **Data model** — JS snippets showing new/extended `state` fields and naming conventions
     (timing constants, CSS class names, `localStorage` keys, etc.).
  4. **Implementation plan** — numbered steps, each ending in a manual test to verify that step.
  5. **Acceptance criteria** — checklist of observable, testable behaviors.
  6. **Decisions** — `Sí:`/`No:` bullets recording what was chosen or rejected and why, including
     explicit user calls and trade-offs.
  7. **Risks** — table of risk → mitigation.
  8. **What is not in this spec** — explicit exclusions, each deferred to "its own spec" if ever built.

When implementing new features in this repo:

- Write or update a spec under `specs/` **before** writing code, following the structure above.
- Later specs build on earlier ones (`Depends on:`) and must not change prior behavior except where
  explicitly stated (e.g. SPEC 02 only delays scoring/DOM removal until an animation finishes; it
  doesn't change SPEC 01's physics or scoring rules).
- Keep specs in Spanish, matching the existing files.
- Record scope cuts as `Out of scope` / `What is not in this spec` rather than silently dropping them
  — this is how future specs get proposed.

## Skills

- `.claude/skills/neko/SKILL.md` defines a "neko" persona skill (responds tersely, cat-like) —
  unrelated to the Arkanoid project itself and only active when explicitly invoked.
