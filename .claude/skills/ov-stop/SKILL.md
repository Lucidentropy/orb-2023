---
name: ov-stop
description: End the Orbital Velocity issue session started with /ov-start and sum up where each issue stands.
disable-model-invocation: true
---

# End the Orbital Velocity issue session

1. Start no more issues. Bring the one being worked on to a state where the game runs: finish it if it is nearly done, otherwise leave it Queued with a log line saying what is in place and what is left. Don't undo its changes.
2. Update `docs/ov-issues.md` so every issue's status, files and log are current. Queued, Review and Needs you issues stay open for the next `/ov-start`.
3. Stop any preview server or background task this session started.
4. Run `node .claude/skills/ov-start/cost.mjs idle`, then show the final dashboard table with its Cost column, how many issues were done, and which files have uncommitted changes from this session.

Don't commit unless the user asks. After this, treat messages normally again: they are no longer filed as issues.
