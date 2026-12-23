---
name: ov-start
description: Start an Orbital Velocity issue session, where every message is filed as an issue and worked through one at a time until /ov-stop.
argument-hint: '[first issue]'
disable-model-invocation: true
---

# Orbital Velocity issue session

The session is on from now until the user types `/ov-stop`. While it is on, treat each message as something for the queue. The user should never have to repeat the command.

First issue, if one was given: $ARGUMENTS

## Starting

1. Read `docs/ov-issues.md`, or create it in the format below. Issues left open by an earlier session are still in the queue.
2. Read the parts of `docs/orbital-velocity.md` that the first issue needs, not the whole file.
3. Show the dashboard. With nothing queued, say the session is on and end the turn.

## Each message

Decide what it is, file it in `docs/ov-issues.md` straight away, then carry on with the current issue:

- **A new issue:** the default. Give it the next number and put it at the back of the queue. A message with several unrelated problems becomes several issues.
- **Feedback on an issue:** it starts with a number (`3 still too small`) or plainly refers to one. Add the feedback to that issue and reopen it at the front of the queue. If it could mean two issues, ask which.
- **`3 good`:** mark it Done.
- **`3 first`, `3 drop`, `3 hold`:** move it to the front, drop it, or park it.
- **`status`:** show the dashboard.
- **A question:** answer it briefly without filing anything.

A message that arrives in the middle of an issue is filed, not started. Acknowledge it in one line, such as "Filed as 7". Do not hand it to another session or offer a new session for it. Interrupt the current issue only if the message is about that issue or says to.

## Working

Work on exactly one issue at a time, in this chat, without parallel sessions or worktrees.

1. Mark it Working and run `node .claude/skills/ov-start/cost.mjs work <number>`, which counts tokens towards that issue from here on. Do this again when returning to an issue. Read its earlier attempts and feedback before touching code.
2. Make the smallest change that settles it. If it needs a decision only the user can make, write the question on the issue, mark it Needs you and take the next one.
3. Check it: run the test files covering the change, as separate parallel runs when there are several, and try visible changes in the Sandbox at `/orbital-velocity/test`. Run the whole suite before the queue empties. Say so if something could not be checked.
4. Record what changed, the files touched and what to try, then mark it Review. Only the user marks an issue Done.
5. Report it in one or two lines: number, what changed, what to try. Then reread `docs/ov-issues.md` and start the next queued issue in the same turn.

Other chats can file issues with `/ov-add` at any time, so read the file again right before editing it, change only the lines that need it, and never write back an old copy. Treat an issue's Findings as a starting point and check them against the current code.

Keep going until nothing is Queued, then run `node .claude/skills/ov-start/cost.mjs idle` and end the turn with the dashboard. Run it too whenever a turn ends for any other reason. Issues in Review do not hold up the queue.

Starting a session is not permission to commit or push. Commit only when the user asks. `commit 3` means the files listed on issue 3; name any other issue whose changes share those files.

## Dashboard

While working, keep the app's pinned task list (`mcp__ccd_turn__update_plan`, when available) as the live view: one step per open issue, such as `3 · Mine blast too small`, resent whenever an issue is filed or changes state. It holds 12 steps, so show the current and next issues first and leave out any that don't fit. A step there is checked off when its issue reaches Review.

At the end of a turn, and for `status`, show a table of every issue that is not Done or Dropped, with the ones that need the user first:

| #   | Issue                      | Status    | Cost | Try this                        |
| --- | -------------------------- | --------- | ---- | ------------------------------- |
| 4   | Tractor beam range         | Needs you | 45k  | Should it scale with ship size? |
| 3   | Mine blast too small       | Review    | 310k | Drop a mine beside the Caravan  |
| 5   | Hail button overlaps radar | Queued    |      |                                 |

Add one line under it with how many are done this session.

Cost comes from `node .claude/skills/ov-start/cost.mjs`, which prints the total for each issue across every session and round of feedback, subagents included. Copy its figures and never estimate one; leave the cell blank if there is none. The unit is one fresh input token, with other tokens weighted by their relative price, so it compares issues with each other and is not a share of the plan. When an issue is marked Done, add its cost to its line in the issue file.

## The issue file

`docs/ov-issues.md` is the record, so a session can continue in a new chat or after the conversation is summarized. Reread it whenever the state is unclear, and update it at every change of state.

```md
# Orbital Velocity issues

Next number: 4

## Open

### 3 · Mine blast too small

- Status: Review
- Asked: the mine blast feels too small (the user's own words)
- Files: src/lib/orbitalVelocity/combat.ts
- Try: drop a mine beside the Caravan
- Log:
  - 2026-01-05: radius 40 to 60
  - 2026-01-05, feedback: still too small, add a shockwave

## Done

- 1 · Radar ping too loud (2026-01-04, 120k)
```

Statuses: Queued, Working, Review, Needs you, On hold, Done, Dropped. Numbers are never reused. A Done or Dropped issue shrinks to one line under Done; reopening it moves it back to Open.
