---
applyTo: '**/scripts/**,package.json,schematics/src/**,eslint-rules/src/**'
---

## Cross-Platform Code

Developers run the repository's tooling on Windows (cmd, PowerShell, Git Bash), Linux, and macOS.

- Write scripts in Node.js with `fs` and `path` instead of shell commands such as `rm`, `cp`, or `grep`.
- Normalize file paths before comparing or writing them: Windows uses backslashes.
- Add scripts that developers run to `.github/workflows/windows.yml`.
