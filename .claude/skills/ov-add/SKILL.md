---
name: ov-add
description: File something in the Orbital Velocity issue list (docs/ov-issues.md) from any chat, with or without an issue session running. Use when the user asks to add findings, a bug, an idea or a todo to the OV issues, tickets, queue or table. Only files it, never starts the work.
argument-hint: '[what to add]'
---

# Add to the Orbital Velocity issues

What to add: $ARGUMENTS

With nothing given, file what the user just pointed to, or the findings of this chat's latest search or inquiry.

1. Read `docs/ov-issues.md` right before writing, since another chat may be using it. If it doesn't exist, create it in the format given in `.claude/skills/ov-start/SKILL.md`.
2. Look for an open issue that already covers it. If there is one, add the findings to its log and leave its status alone.
3. Otherwise add an issue at the end of Open with the next number, and raise `Next number`. Separate problems become separate issues. For a long list of findings, show the list and ask which to file.
4. Use small edits that touch only those lines. Never rewrite the whole file. If an edit fails because the file changed, read it again and take the new next number.
5. Reply with the number and title of each issue filed or updated.

Each issue has to make sense to a chat that never saw this one:

```md
### 8 · Homing missiles lose cloaked targets

- Status: Queued
- Asked: what the user wants, in their own words where possible
- Findings: what was learned, with file paths and line numbers, and what is confirmed or only suspected
- Files: none yet
- Try:
- Log:
  - 2026-01-05: added from another chat
```

Don't change any code for it, commit, or run the cost script.
