# Current Status

Status: 2026-12-04

## Goal

- Shared, tool-neutral AI instructions for Claude Code and GitHub Copilot in the standard PWA, with knowledge base and ticket handling.

## Done

- Branch `chore/ai-agent-instructions` with two commits: `chore: add shared AI agent instructions and knowledge base` and `chore: require Cypress tests for features and bug fixes`.
- `CLAUDE.md` and `.github/copilot-instructions.md` are identical tables of contents; content in `docs-ai/`.
- Knowledge base filled with the decisions and open points of the first session (see [session](./sessions/2026-12-04-ai-agent-instructions.md)).

## Open and Next Step

- Next step: the user pushes the branch and opens the pull request (see [open questions](./open-questions.md) no. 1).
- Afterwards: lint, build, and browser test (open questions no. 2 and 3).

## Changed Files (Last Session)

- `CLAUDE.md`, `.github/copilot-instructions.md`
- `.github/instructions/cypress-patterns.instructions.md`
- `.github/skills/figma-to-pwa/SKILL.md`, `.github/skills/diagnosing-bugs/SKILL.md`, `.github/skills/review-changes/SKILL.md`
- `docs-ai/` (all files), `scripts/browser-test.mjs`, `.dockerignore`

## Checks (Last Session)

- Prettier on all changed files: passed.
- Link check of all relative links in the changed Markdown files: passed (except the intended example image links in the ticket templates).
- `node --check scripts/browser-test.mjs`: passed.
- ESLint, `npm run build`, browser test, Cypress compile: not run (no `node_modules`, Chrome does not start in the sandbox).
