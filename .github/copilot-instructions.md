# Intershop PWA: Instructions for AI Agents

Table of contents for every AI agent (GitHub Copilot, Claude Code, and others).
Read a linked file when its trigger applies.
[`CLAUDE.md`](../CLAUDE.md) holds the same table of contents: change both files together.

## Every Task

| Read                                                  | When                                                                                                                 |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| [Working rules](../docs-ai/working-rules.md)          | before every task: scope, coding rules, tests to write (Jest, browser test, Cypress), mandatory checks, final report |
| [Knowledge base](../docs-ai/knowledge-base/README.md) | at session start, during the work, and at handover                                                                   |
| [Project overview](../docs-ai/project-overview.md)    | to build a mental model: stack, architecture, folder structure, commands                                             |
| [Overview of `docs-ai/`](../docs-ai/README.md)        | to find any other AI document                                                                                        |

## Tickets

| Read                                                            | When                                                                     |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Ticket handling](../docs-ai/ticket-handling/README.md)         | the user points to a feature or bug ticket in `docs-ai/ticket-handling/` |
| [Feature ticket](../docs-ai/ticket-handling/feature/feature.md) | implementing a feature ticket (images in the same folder)                |
| [Bug report](../docs-ai/ticket-handling/bug/bug-report.md)      | fixing a bug ticket (images in the same folder)                          |

## Coding Patterns

Copilot applies these files automatically through their `applyTo` glob.
Other agents read a file before editing files that match its glob.

| Read                                                                                  | Applies to                                                         |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| [Naming patterns](./instructions/naming-patterns.instructions.md)                     | all files                                                          |
| [Commit style](./instructions/commit-style.instructions.md)                           | commits, commit messages, pull request titles                      |
| [Component patterns](./instructions/component-patterns.instructions.md)               | `**/*.component.{ts,html}`                                         |
| [Service patterns](./instructions/service-patterns.instructions.md)                   | `**/*.service.ts`                                                  |
| [State management patterns](./instructions/state-management-patterns.instructions.md) | `**/*.ts`                                                          |
| [Error handling](./instructions/error-handling.instructions.md)                       | `**/*.ts`                                                          |
| [Performance patterns](./instructions/performance-patterns.instructions.md)           | `**/*.ts`                                                          |
| [Anti-patterns](./instructions/negative-patterns.instructions.md)                     | `**/*.ts`                                                          |
| [Testing patterns](./instructions/testing-patterns.instructions.md)                   | `**/*.spec.ts`                                                     |
| [Cypress patterns](./instructions/cypress-patterns.instructions.md)                   | `e2e/**/*.ts` (write a Cypress test for every feature and bug fix) |
| [Styles](./instructions/styles.instructions.md)                                       | `**/*.scss`, `**/*.html`                                           |
| [Migration notes](./instructions/migration-notes.instructions.md)                     | `docs/guides/migrations.md`                                        |
| [CI/CD workflows](./instructions/workflows.instructions.md)                           | `.github/workflows/*.yml`                                          |
| [Formly guide](../docs/guides/formly.md)                                              | forms with Formly and the PWA's `ish-*` types                      |

## APIs and Testing

| Read                                                         | When                                                           |
| ------------------------------------------------------------ | -------------------------------------------------------------- |
| [API rules](../docs-ai/apis/README.md)                       | a task touches the ICM REST API or the SPARQUE.AI API          |
| [Browser tests](../docs-ai/testing/browser-tests.md)         | a change affects the behavior or appearance of the application |
| [Test environments](../docs-ai/testing/test-environments.md) | running the application or tests against a backend             |

## Skills

Copilot discovers the skills in `.github/skills/` automatically.
Other agents read the `SKILL.md` when its trigger applies.

| Skill                                                                    | When                                                                            |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| [diagnosing-bugs](./skills/diagnosing-bugs/SKILL.md)                     | something is broken, throwing, failing, or slow                                 |
| [figma-to-pwa](./skills/figma-to-pwa/SKILL.md)                           | a figma.com link, UI from a Figma design, or Figma variables and styles to SCSS |
| [research](./skills/research/SKILL.md)                                   | a topic, docs, or API facts need to be researched                               |
| [resolving-merge-conflicts](./skills/resolving-merge-conflicts/SKILL.md) | a git merge or rebase conflict is in progress                                   |
| [review-changes](./skills/review-changes/SKILL.md)                       | reviewing a branch, a PR, or work-in-progress changes                           |
| [writing-for-agents](./skills/writing-for-agents/SKILL.md)               | creating or editing skills, instructions, or any document in `docs-ai/`         |
| [pr-description](./skills/pr-description/SKILL.md)                       | only on the user's explicit request: write the PR description                   |

## Documentation

- [Documentation overview](../docs/README.md): developer guides, architectural concepts, and operational setup.
