---
title: "How to run several coding agents at once without losing track"
description: "Most of the time, only one of my coding agents was really working. Four steps to keep several moving at once, with pictures."
slug: run-several-coding-agents
date: 2026-12-27
author: Samir Kattel
authorUrl: https://github.com/probablysamir
image: /blog/agents-timeline.png
---

Running coding agents in parallel is mostly a myth. At least it was for me.

![Cartoon in two halves. What I imagined: four robots all typing. What my logs showed: one typing, one asking to run the tests, one saying it's done, and one asleep](/blog/agents-robots.png)

I checked my logs for a full day of work. **79% of the time any agent was busy, it was just one.** The others had finished, or they were waiting for me to answer.

An agent that's waiting for you isn't running in parallel. It's just another open tab.

Here's how to fix it:

1. **Pick tasks that don't need you at the same time.**
2. **Give each agent its own folder.**
3. **Make waiting visible.**
4. **Review in order, and merge one at a time.**

## Why it happens

Here's that day. Each row is one session, and dotted means idle:

![Timeline of one day of agent sessions, one per row. The bars rarely overlap, and yellow marks the short stretches when two or more were working](/blog/agents-timeline.png)

I also looked at four days of messages, 528 of them. When I was looking at an agent, I usually replied within a minute. But one reply in six took more than ten.

The agents weren't slow. They had stopped, and I was somewhere else.

## Step 1: Pick tasks that don't need you at the same time

Some tasks need you every few minutes. Others can run alone for a while.

| Needs you a lot | Can run alone |
|---|---|
| Designing a feature | Adding tests |
| Anything visual | Upgrading a dependency |
| A bug you can't reproduce | A bug with a failing test |

Run **one from the left with one or two from the right**. Two from the left means doing two hard things badly.

Then give each agent a short brief:

```text
Goal: search results load in pages of 20.
Your files: src/search/ and its tests. Nothing else.
Done when: npm test passes, with a new test for the last page.
Ask me before: adding a dependency or changing the API.
```

It takes two minutes. It also tells you what the session was for when you come back an hour later.

## Step 2: Give each agent its own folder

Two agents editing one folder can mix up their work. One commits a login fix, and half of the other's search feature goes with it.

![In one folder, a login fix ships with half of search inside. With a folder each, you get two clean branches](/blog/agents-folders.png)

Git worktrees fix this. A worktree is a second folder on its own branch, in the same repository:

```sh
git worktree add ../app-search -b search
git worktree add ../app-login -b login
```

Open one agent in each. This works with any agent. Claude Code can also do it in one step:

```sh
claude --worktree search
```

Worktrees don't separate everything, though:

- **`.env` and `node_modules`** aren't copied. Set them up in each folder.
- **Ports** are shared. Give each dev server its own.
- **The database** is shared. One agent's migration affects them all.
- **`git stash`** is shared. Ask agents to commit instead.

## Step 3: Make waiting visible

You don't need to watch agents work. You need to know when one stops.

![Three states. Working: leave it alone. Asking: go here first. Finished: review it next](/blog/agents-states.png)

Always answer questions first. Ten seconds from you can start another twenty minutes of work.

In a row of terminal tabs, all three states look the same. Some ways to fix that:

- **Only using Claude Code?** Run `claude agents` to see its background sessions on one screen, grouped by who needs input. It's still a research preview.
- **Mixing agents?** Use a tool that shows them together. We're building one, and it's further down.
- **Staying with tabs?** Name them after the task. "search" tells you more than "claude 3".

You can also cut down the questions. If an agent keeps asking to run `npm test`, allow it for good. Still make it ask before anything you can't undo, like pushing or deleting.

## Step 4: Review in order, and merge one at a time

One rule helps more than any tool: **when something is finished, review it before you start something new.**

For each finished branch:

1. Reread the brief.
2. Run `git diff main...search` and check which files changed. Ask about any that weren't in the brief.
3. Run the tests.
4. Merge it.
5. Update the other branches, then run their tests again.

Don't skip the last one. Two branches can both pass their tests and still break together:

![Branch A renames total and branch B adds a call to total. Git merges both without a conflict, and the app crashes](/blog/agents-merge.png)

Git compares lines of text. It doesn't run your code, so only the tests can catch this.

Then clean up:

```sh
git worktree remove ../app-search
git branch -d search
```

Git stops you if there are uncommitted changes. It won't warn you about ignored files like `.env`, so save those first.

## How many agents should you run?

**Start with two.** Anthropic's [course on parallel sessions](https://academy.claude.com/courses/ai-native-sdlc-playbook/parallel-sessions-and-subagents) says two or three is "a sensible starting point", and to add more "only while review is keeping up."

Before you add another, ask yourself:

- Is anything finished but not reviewed?
- Has anything been waiting for more than ten minutes?
- Can I say what each session is doing without looking?

## How Drawa helps

I work on [Drawa](https://drawa.cc), a free, open-source canvas for running coding agents side by side. It's early, and losing track of sessions is a big part of why we're building it.

![Two agent sessions side by side in Drawa, each connected to the files it read and edited](/blog/several-agents.png)

- **Every session is a card.** Use Claude Code, Codex, OpenCode or Antigravity, all on one screen.
- **You see what each one touched.** Its files sit right next to it.
- **You know who's waiting.** The browser tab shows a count, and you can turn on notifications.

Drawa doesn't create worktrees for you yet. Every card works in the folder you opened, so for tasks that might collide, open a second Drawa in the other worktree:

```sh
DRAWA_PORT=8766 drawa ../app-search
```

[Try the canvas in your browser](https://drawa.cc/play/). There's nothing to install.

## Common questions

### Can two agents work in the same folder?

Yes, if only one is editing. The other can read the code and answer questions.

### Can Claude Code and Codex work on the same project?

Yes. Give each its own worktree, then merge the branches as usual.

### Do more agents use up my limit faster?

Yes. Sessions on one account share the same allowance. If you run out mid-task, here's [how to carry on in Codex](/blog/claude-code-usage-limit-codex/).

## How I measured this

I ran a script over the Claude Code logs on my Mac, using timestamps and message types. It covers 26 sessions, nearly all from the same four days. Across all of them, only one agent was working 83% of the time.

An agent counts as working from my message until its last activity before my next one. I left out silent gaps of over 15 minutes, since my laptop was sometimes asleep. In the timeline, very short bursts are drawn a little wider so you can see them.

It's one person's logs, so your number may be different. It's worth checking.

---

*Sources: Claude Code docs on [worktrees](https://code.claude.com/docs/en/worktrees) and [agent view](https://code.claude.com/docs/en/agent-view), the [git worktree manual](https://git-scm.com/docs/git-worktree), and Anthropic's [parallel sessions lesson](https://academy.claude.com/courses/ai-native-sdlc-playbook/parallel-sessions-and-subagents).*
