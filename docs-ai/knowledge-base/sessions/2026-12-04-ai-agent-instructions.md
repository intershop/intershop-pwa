# Session 2026-12-04: Shared AI Agent Instructions

## Goal

Merge the AI rules of an earlier project with the AI instructions of the standard PWA, so that Claude Code and GitHub Copilot work from the same documents.
Add ticket handling, a knowledge base, and the rule to write Cypress tests for every feature and bug fix.

## Starting Point

- Existing standard PWA instructions: `.github/copilot-instructions.md`, `.github/instructions/`, `.github/skills/`.
- German AI rules of an earlier project (working rules, knowledge base, browser test, API rules, Figma rules), translated and generalized; customer-specific content was left out.

## Plan

1. Move the content of `.github/copilot-instructions.md` to `docs-ai/project-overview.md` and turn both entry points into tables of contents.
2. Translate and generalize the working rules, knowledge base, browser test, and API rules into `docs-ai/`.
3. Add ticket templates, the Cypress rule, and the Figma design token section.

## Decisions

All entries of 2026-12-04 in [`decisions.md`](../decisions.md).

## Changes

- `CLAUDE.md`, `.github/copilot-instructions.md`: identical tables of contents
- `docs-ai/`: working rules, project overview, knowledge base, ticket handling, API rules, testing
- `.github/instructions/cypress-patterns.instructions.md`: Cypress conventions for `e2e/**/*.ts`
- `.github/skills/figma-to-pwa/SKILL.md`: section on design tokens
- `.github/skills/diagnosing-bugs/SKILL.md`, `.github/skills/review-changes/SKILL.md`: references to `docs-ai/`
- `scripts/browser-test.mjs`: CDP browser smoke test with three example steps
- `.dockerignore`: excludes `docs-ai`, generated section updated

## Checks

- Prettier on all changed files: passed
- relative link check of the changed Markdown files: passed
- `node --check scripts/browser-test.mjs`: passed
- ESLint, `npm run build`, browser test, Cypress compile: not run (no `node_modules`; Chrome does not start in the sandbox)

## Result

- The known issues of the earlier project were not taken over.
  The generally applicable entries were checked against the standard PWA code and do not occur here: `suggestSearch$` in `src/app/core/store/shopping/search/search.effects.ts` reports errors with `mapErrorToAction`, `SparqueProductMapper.fromSuggestionsData` and `SparqueCategoryMapper.fromSuggestionsData` handle missing lists, and `ServerHtmlDirective.patchElements` uses `Array.from(...)`.
  The other entries concerned customer themes and customer backends.

## Handover to the Next Session

- Status: two commits on `chore/ai-agent-instructions`, knowledge base filled; not pushed yet.
- Next concrete step: push the branch and open the pull request.
- Open: [open questions](../open-questions.md) no. 1 to 5.
- Needed from the user: push and pull request, decision on the `.claude/skills` symlink.
