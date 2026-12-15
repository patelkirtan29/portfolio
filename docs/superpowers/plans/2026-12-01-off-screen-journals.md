# Off-Screen Journals — Implementation Plan

Extend the existing Personal Craft chapter into four full-page journals. Keep the existing React/Vite app, GSAP, saved profile, voice controller and single visitor flow. Native View Transitions with a GSAP Flip fallback provide card/page morphing. URL/history navigation supports direct routes and back/forward without a modal.

- Root: typed append-only data schema, route/history lifecycle, journal shell/photo component, App integration and knowledge grounding.
- Worker 1: Canvas/SVG card art and bento replacement, with idle/visibility/reduced-motion cleanup.
- Worker 2: kitchen and cellar journal content with ticket scrubber, filters/compass, empty photo slots and unset score handling.
- Worker 3: movement and trails journal content with cadence switch, explicit muted audio, elevation scrubber and galleries.

Only owner-supplied personal facts are seeded. No invented recipes, prep times, bottle names, tasting scores, route distances, dates or named peaks. Missing entries render useful placeholders. Journal details become available by appending typed objects to src/data/offScreenJournal.ts.

Implementation only: no tests, builds, typechecks, browser checks or preview servers, per user instruction. Save to the original Herald project folder after integration.

Source implementation integrated and saved. Runtime/visual/build verification is intentionally deferred to the user.
