# Ticket Handling

Hand a ticket (feature or bug) to the AI agent as a local working file.

```text
ticket-handling/
├── feature/
│   ├── feature.md       template for a feature ticket
│   └── *.png, *.jpg     designs, mockups, screenshots (local only)
└── bug/
    ├── bug-report.md    template for a bug report
    └── *.png, *.jpg     screenshots, recordings, log excerpts (local only)
```

## For the User

1. Fill in `feature/feature.md` or `bug/bug-report.md`.
   Replace the comments with the ticket content.
2. Put images that belong to the ticket next to the file and reference them by file name in the ticket (e.g. `![checkout](checkout-design.png)`).
3. Tell the agent which ticket to work on, e.g. "implement the feature in `docs-ai/ticket-handling/feature/feature.md`".
4. After the ticket is done, restore the template with `git restore docs-ai/ticket-handling` and remove the images.

Only the templates are versioned.
The `.gitignore` in this folder keeps images and other added files out of Git.

## For the AI Agent

When the user points you to a ticket in this folder:

1. Read the ticket file completely and view every image in its folder (images are shown when read with the file tool).
   Treat the ticket as the specification of the task.
2. Follow the [working rules](../working-rules.md) and start the session in the [knowledge base](../knowledge-base/README.md).
3. Summarize your understanding of the ticket, the affected areas, and open questions, and clarify them before implementing.
   For a bug, reproduce it first (see the `diagnosing-bugs` skill).
4. Check the acceptance criteria of a feature or the expected behavior of a bug one by one in the final report.
5. Keep the filled-in ticket file out of commits: it is the user's local working file.
   Record lasting findings in the knowledge base instead.
