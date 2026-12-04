# AI Documentation

This folder holds everything AI agents (Claude Code, GitHub Copilot, and others) need beyond the code: working rules, the knowledge base, ticket handling, API rules, and test instructions.
The entry points are [`CLAUDE.md`](../CLAUDE.md) and [`.github/copilot-instructions.md`](../.github/copilot-instructions.md), two identical tables of contents.

The product documentation stays in [`docs/`](../docs/README.md); coding patterns per file type stay in [`.github/instructions/`](../.github/instructions/), skills in [`.github/skills/`](../.github/skills/).

```text
docs-ai/
├── README.md                 this overview
├── project-overview.md       stack, architecture, folder structure, commands
├── working-rules.md          binding rules: scope, coding, checks, final report
├── knowledge-base/           working state across sessions and tools
│   ├── README.md             reading order and maintenance rules
│   ├── current-status.md     goal, status, next step (overwritten at handover)
│   ├── decisions.md          decisions with date and reasoning (append only)
│   ├── open-questions.md     open questions and points with status
│   ├── known-issues.md       errors found, confirmed or suspected
│   ├── sessions/             one log per working session
│   └── templates/session.md  template for session logs
├── ticket-handling/          feature and bug tickets as local working files
│   ├── README.md
│   ├── feature/feature.md    feature template (+ images, local only)
│   └── bug/bug-report.md     bug template (+ images, local only)
├── apis/                     API rules and local API specifications
│   ├── README.md             rules for ICM and SPARQUE
│   ├── icm/                  OpenAPI specifications of the ICM REST API
│   └── sparque/              OpenAPI specifications of SPARQUE.AI
└── testing/
    ├── browser-tests.md      graphical browser test (scripts/browser-test.mjs)
    └── test-environments.md  environment.development.ts, test users, theme overrides
```

## Rules for This Folder

- Write in English.
- Keep names general: this is the standard PWA, so customer names, customer systems, and project-specific values stay out.
- Keep each meaning in one place and link to it; see the `writing-for-agents` skill when you change an AI document.
- Add a new document to the table of contents in both entry points.
