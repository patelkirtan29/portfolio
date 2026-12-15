# Final Chambers and Closing Chapters Implementation Plan

**Goal:** Implement GoLlama, Job Intelligence and the production-proof/skill/raven finale in the existing local Herald app.

**Architecture:** Reuse the generic asynchronous ThreeHost for both chambers. A small in-memory HeraldBus records actual exhibition visits and explicit simulation/proof interactions. Closing sections derive an honest four-point dossier from those visits and the current profile.

**Constraints:** Implementation only; no tests, builds, typechecks, development servers or browser checks, per the user's instruction. Keep all six current exhibits, theme and editable content. Keep project authorship accurate, preserve Shaligram experience and omit phone/GWU GPA. Save source to the original Herald folder as implementation progresses.

- [x] Add shared HeraldBus with stable subscription snapshots and session-only events; connect artifact opens and chamber interactions.
- [x] GoLlama: lazy Rapier collision ballistics, frosted bearer boundary with Fresnel shockwave, auth seals and worker transit, PR17 provenance and accessible dock.
- [x] Job Intelligence: reversible timeline/camera, manual OrbitControls, paired Flip card surfaces, Gmail/Ollama/Calendar diorama, screenshot provenance slots and dock.
- [x] Shaligram: viewport-triggered 2D spring race bars and inline just-in-time voice proof cards.
- [x] Transparency: hairline capability/familiarity rows, research strictly editorial prose.
- [x] Raven: five tracks, four tailored bullets from inspected exhibits only (or honest fallback), clipboard feedback and contact links.
- [x] Integrate lazy exhibit routes, save README, synchronize source and dependencies to original project. Leave runtime verification to the user.

Implementation is complete in source. Runtime, visual, typecheck and production-build verification are deliberately left to the user; no checks or preview servers were run for this revision.
