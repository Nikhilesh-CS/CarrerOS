# CareerOS

CareerOS is a local-first Career Intelligence Operating System. External platforms provide evidence; the user's explainable Career Graph is the source of truth.

CareerOS begins as a Career Navigator: it helps a learner choose a direction, creates a practical roadmap, and identifies the next best step toward career readiness.

The product is governed by the [CareerOS Product Constitution](docs/PRODUCT_CONSTITUTION.md): every feature must reduce career confusion by improving direction, evidence, readiness, or a concrete next action.

## Phase 1 foundation

- Electron desktop shell with a React interface
- Typed, source-agnostic `Achievement` domain model
- Plugin SDK and registry for independent connectors
- SQLite-backed local persistence (WebAssembly SQLite stored offline in the desktop workspace)
- Explainable skill calculations derived from evidence
- Discover onboarding: interests, career goal, and sustainable weekly study time
- Goal-based roadmap engine with prerequisite-aware next-best-action guidance

## Run locally

```bash
npm install
npm run dev
```

## Architecture

```text
apps/desktop          Electron application and user interface
packages/core         Career graph domain and skill intelligence
packages/plugin-sdk   Stable connector contracts
packages/connectors   Independently installable connector implementations
packages/skill-packs  Versioned curriculum, practice, and guidance content
```

The current Manual Evidence connector is intentional: it provides an offline, policy-safe ingestion path while official OAuth/API connectors are introduced one at a time.

## Local data architecture

The desktop application owns a versioned SQLite career database. The database stores normalized achievements and their evidence, skills, metadata, and verification state; it is persisted locally through the desktop runtime. This gives connectors a single normalized write target without coupling the Career Graph to any platform API.

The same database also owns the learner profile and roadmap. Career guidance is therefore explainable: each recommended step is tied to a selected goal and its completed prerequisites, rather than an opaque recommendation.

Verified connector evidence can automatically complete a roadmap item only when its category and skill evidence meet the item’s requirements. Weaker or user-confirmed evidence is recorded as a review recommendation. Every decision is persisted as an audit event for explainability.

## Evidence Inbox

The Evidence Inbox records certificate, course, project, and lab proof against a chosen roadmap target. Manually added evidence is always labelled user-confirmed; it cannot impersonate a verified platform integration. The inbox displays the decision CareerOS made, while connector-provided verified evidence can trigger the guarded automatic-progress workflow.

## GitHub connector

The GitHub connector uses GitHub's official OAuth Device Flow and imports only public repositories owned by the user. Forked and archived repositories are ignored. Each imported repository becomes verified project evidence, with language-derived skills when available. Tokens are intentionally session-only until the secure credential-storage phase is implemented.

## Skill Packs

Skill Packs are independent, versioned content modules. A pack adds learning resources, project briefs, evidence suggestions, interview focus, and certification milestones for one career path. The initial Cybersecurity Foundations pack demonstrates the model; other paths use starter packs until their curated content is added.
