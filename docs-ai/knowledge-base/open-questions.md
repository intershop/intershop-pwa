# Open Questions and Points

Status: open, answered, done.
Answered questions stay until they are transferred to `decisions.md` or done.

| No. | Question or point                                                                                                | Concerns            | Status | Answer or note                                                |
| --- | ---------------------------------------------------------------------------------------------------------------- | ------------------- | ------ | ------------------------------------------------------------- |
| 1   | Push branch `chore/ai-agent-instructions` and open the pull request against `develop`                            | user, Git           | open   | the AI agent had no SSH access in its sandbox                 |
| 2   | Run `npm run lint` and `npm run build` for the branch                                                            | checks              | open   | not run: no `node_modules` in the agent's environment         |
| 3   | Run `node scripts/browser-test.mjs` once after `npm run build` and adapt the steps if needed                     | browser test        | open   | not run: Chrome does not start inside the agent's sandbox     |
| 4   | Should `.claude/skills` become a symlink to `.github/skills`, so that Claude Code discovers the skills natively? | Claude Code, skills | open   | until then `CLAUDE.md` points to `.github/skills/` explicitly |
| 5   | Review of the `docs-ai/` documents by the documentation team                                                     | documentation       | open   | listed as open task in the pull request                       |
