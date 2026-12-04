# Knowledge Base

This knowledge base keeps the working state, so that every new session (independent of the AI tool, e.g. CLI, IDE plugin, or Copilot) continues without loss.
The chat history is not memory: what counts is written in these files.

## Files

| File                   | Content                                                                | Maintenance                                |
| ---------------------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| `current-status.md`    | goal, status, next step, checks of the last session                    | overwritten at every handover              |
| `decisions.md`         | decisions made, with date and reasoning                                | append only                                |
| `open-questions.md`    | open questions to the user and open technical points, with status      | update continuously                        |
| `known-issues.md`      | errors found in the PWA and its backends, marked confirmed / suspected | update continuously                        |
| `sessions/`            | one log per working session (file name with date)                      | one file per session, close it at handover |
| `templates/session.md` | template for new session files                                         | change only on the user's request          |

Permanent technical rules live in [`../apis/`](../apis/README.md) and [`../testing/`](../testing/browser-tests.md), not here.

## Session Start

1. Read `current-status.md`, `open-questions.md`, and the newest file in `sessions/`.
   Read `decisions.md` when reasons are needed.
2. Read only those files from `../apis/`, `../testing/`, and `known-issues.md` that concern the task.
3. Tell the user briefly what you build on and which open points are relevant for the task.
   The planning phase follows.

## During the Work

- At the start of a task, create a session file `sessions/YYYY-MM-DD-topic.md` from `templates/session.md` and record goal, plan, and results in it.
- Enter decisions in `decisions.md` as soon as they are made.
- Enter open questions in `open-questions.md` as soon as they come up.
- Enter found errors in `known-issues.md`.
- Record executed checks with command and result in the session file.

## Handover

A handover happens at the end of a session, on a change of topic, when the context gets long, or on the user's request.

- Close the session file and overwrite `current-status.md`.
  A new session must be able to continue with the files in this folder alone.
- The handover contains: goal, status (done and open), changed files with path, executed checks with result or the reason why they did not run, known limitations, the next concrete step, and the answers needed from the user.
- When the context gets short, write the handover early instead of at the end.
- Name the path of the session file in the final report.

## Content and Quality

- Keep proven facts apart from assumptions and mark them as "confirmed" or "suspected", as in `known-issues.md`.
- Name sources with file path, for code with file and symbol.
  Quote only the relevant excerpts of logs or responses.
- Keep session files short (about one page).
  Details belong in the matching topic file, which is linked.
- Replace outdated content or mark it as outdated with a date.
- Knowledge from this folder is a working note.
  Check it against code and API documentation before implementing.
  In case of a contradiction, code and `../apis/` win, and the contradiction is noted in `open-questions.md`.
- Use absolute dates in the format YYYY-MM-DD.

## Never in the Knowledge Base

This repository is public. Keep the following out of every file in this folder:

- credentials, tokens, passwords, and the content of `environment.development.ts` or other unversioned configuration files
- personal data, customer names, customer data, production orders, or accounts
- content of unversioned files or result folders

## Scope

- The files in this folder are versioned like the rest of the project code.
- Older session files are kept.
  From about 20 session files on, ask the user whether to move them to `sessions/archive/`.
