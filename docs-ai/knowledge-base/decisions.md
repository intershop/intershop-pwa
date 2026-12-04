# Decisions

Append only, never rewrite.
When a decision changes, add a new entry that refers to the old one.

Format per entry:

```markdown
## YYYY-MM-DD Title

- Decision:
- Reasoning:
- Rejected alternatives:
```

## 2026-12-04 Shared AI Instructions for Claude Code and GitHub Copilot

- Decision: `CLAUDE.md` and `.github/copilot-instructions.md` are identical tables of contents; the content lives in tool-neutral files under `docs-ai/`, `.github/instructions/`, and `.github/skills/`.
- Reasoning: both tools must work from the same rules, and a change must be made in one place only.
- Rejected alternatives: separate rule sets per tool.

## 2026-12-04 Folder `docs-ai/` in the Repository Root

- Decision: all AI documents live in `docs-ai/` in the repository root, not under `docs/`.
- Reasoning: every file under `docs/` needs knowledge base sync labels (`docs/check-kb-labels.js`), must be linked in `docs/README.md`, and is published with the developer documentation; the AI working state is not meant for that.
- Rejected alternatives: `docs/ai/`.

## 2026-12-04 English and General Names

- Decision: every AI document is written in English, and names are kept general (no customer or project names).
- Reasoning: the repository is the public Intershop standard PWA and is used by many projects.
- Rejected alternatives: keeping the German documents of an earlier project.

## 2026-12-04 No Customer-Specific API Specifications

- Decision: no OpenAPI specifications are committed; `apis/icm/` and `apis/sparque/` only explain where a project puts its own specifications.
- Reasoning: the available specifications were customer-specific and the repository is public.
- Rejected alternatives: committing the specifications of an earlier project.

## 2026-12-04 Figma Design Tokens in the Existing Skill

- Decision: the rules for moving Figma variables and styles into the theme are a section of `.github/skills/figma-to-pwa/SKILL.md`, not a separate skill.
- Reasoning: decided by the user; the existing skill already handles Figma designs, so design tokens are one more step of the same source.
- Rejected alternatives: a separate Figma design token skill.

## 2026-12-04 Ticket Handling: Only Templates in Git

- Decision: only `ticket-handling/feature/feature.md` and `ticket-handling/bug/bug-report.md` are versioned; filled-in tickets and images are ignored by `ticket-handling/.gitignore` and reset with `git restore docs-ai/ticket-handling` after the ticket.
- Reasoning: tickets can contain customer data and must not end up in the public repository.
- Rejected alternatives: committing filled-in tickets.

## 2026-12-04 Cypress Tests for Every Feature and Bug Fix

- Decision: every feature and bug fix comes with Jest unit tests, browser test steps, and Cypress end-to-end tests; Cypress tests run only in the CI pipeline (`.github/workflows/integration.yml`, job `Cypress`) or on the user's explicit request, never at commit.
- Reasoning: requested by the user; every change gets end-to-end coverage, while local commits and checks stay free of the long Cypress runs.
- Rejected alternatives: running Cypress locally as part of every check.
