---
title: "How to run several coding agents at once without losing track"
description: "I measured 528 messages across 26 agent sessions. Most of the time only one was working. Here's the setup that keeps several moving."
slug: run-several-coding-agents
date: 2026-12-26
author: Samir Kattel
authorUrl: https://github.com/probablysamir
image: /blog/several-agents.png
---

On Christmas Eve I worked with 13 different coding agent sessions. It felt like running a small team.

Then I went through the session logs on my Mac to see how much of that work really overlapped. At least one agent was busy for about 22 hours. For only 17% of that time were two or more busy at once. Three or more, 2%.

The rest of the time, one agent was working. The other sessions were finished, or waiting for me.

That's what losing track looks like. Nothing crashes. You just have five agents open and get the speed of one. This post covers how to fix that: how to split the work, keep agents out of each other's files, see who needs you, and review what comes back.

Here's the short version:

| Problem | What to do |
|---|---|
| Agents need you at the same moment | Pair one task that needs you with one that doesn't |
| Agents overwrite each other | One task, one branch, one folder |
| An agent waits and you don't notice | Use one screen that shows who's waiting |
| You forget what a session was for | Write the goal down before you start it |
| Finished work piles up | Review the oldest one before starting anything new |

## Where the time goes

The logs cover 26 sessions and 528 messages I typed, nearly all of them over four days. Three things stood out.

**I'm quick when I'm looking.** Half the time, I replied within a minute of an agent finishing.

**I'm terrible when I'm not.** One reply in six took more than 10 minutes. In 45 cases it took over half an hour, and only 19 of those were long breaks of more than four hours, like going to bed.

**I switch constantly.** A third of my messages went to a different session from the one before. Each time, I had to remember what that session was doing.

So a second agent didn't double my output. It gave me a second thing to forget about.

I'm not the only one. In a [Product Hunt thread](https://www.producthunt.com/p/vibecoding/running-3-4-claude-code-codex-sessions-at-once-what-breaks-first-for-you) about running three or four sessions, the person who started it said the first thing to break was "losing track of which terminal is blocked on a permission prompt."

## Step 1: Pick tasks that don't need you at the same time

Most advice says to split work so that agents touch different files. That's right, but it's only half of it. You should also split it by how much attention each task needs.

| Needs you a lot | Can run alone for a while |
|---|---|
| Designing a new feature | Adding tests to code that already works |
| Anything visual | Upgrading a dependency and fixing what breaks |
| A bug you can't reproduce yet | A bug with a failing test |
| Changing a database schema | Reading the code and answering a question |

Run one task from the left with one or two from the right. Two from the left at once means you're doing two hard things badly.

The tasks on the right have something in common: the agent can check its own work. If it can run a test and see it fail, it doesn't need to ask you whether it's done.

### Write the task down before you start

Give each agent a short brief. It takes two minutes, and it also tells you what that session was for when you come back to it an hour later.

```text
Goal: search results load in pages of 20.
Your files: src/search/ and its tests. Don't edit anything else.
Done when: npm test passes, including a new test for the last page.
Ask me before: adding a dependency or changing the API response.
If you're blocked, stop and say what you need in one line.
```

The "Your files" line prevents most conflicts. The "Ask me before" line saves you from the other kind of interruption, where the agent asks about everything because you never said what it could decide.

## Step 2: Give each agent its own folder

If two agents work in the same folder, this will happen sooner or later. Agent A is halfway through `search.js`. Agent B finishes a login fix, stages everything and commits:

```sh
git add -A
git commit -m "Fix login"
git show --stat --format=%s
```

```text
Fix login

 login.js  | 1 +
 search.js | 1 +
```

The login fix now contains half of the search feature. Neither agent did anything strange, and nothing warned you.

A git worktree solves this. It's a second folder, on its own branch, that shares the same repository:

```sh
git worktree add ../app-search -b search
git worktree add ../app-login -b login
```

Open one agent in each folder. This works with any agent, because each one just sees a normal project.

Claude Code can also do it for you:

```sh
claude --worktree search
```

That creates the folder under `.claude/worktrees/search` with a branch called `worktree-search`, and starts Claude in it. It starts from your repository's default branch, so work you've only committed to another branch won't be there. Set `worktree.baseRef` to `"head"` if you want it to start from where you are.

Git also protects you from one easy mistake. If you try to open a branch that another worktree is using, it refuses:

```text
fatal: 'search' is already used by worktree at '/home/you/app-search'
```

### What a worktree doesn't separate

A worktree separates files and branches. These still catch people out:

- **Ignored files don't come along.** A new worktree has no `.env` and no `node_modules`. Install again, and copy the env file. For worktrees that Claude Code creates, list the files you want in `.worktreeinclude` and it copies them for you.
- **Ports are shared.** Two dev servers can't both use port 3000. Give each worktree its own.
- **The database is shared.** If one agent runs a migration, every agent gets it. Use a separate database for any task that changes the schema.
- **The stash is shared.** Run `git stash` in one worktree and it appears in `git stash list` in all of them. Ask agents to commit to their branch instead.
- **Your computer is shared.** Two 3D renders at the same time overheated my Mac. Heavy jobs now run one at a time, on another machine.

## Step 3: Make waiting visible

This is the step I was missing, and it's the one my numbers point to. You don't need to watch agents work. You need to know when one stops.

An agent is in one of three states:

1. **Working.** Leave it alone.
2. **Waiting for an answer.** Go there first. A ten second reply can start another twenty minutes of work.
3. **Finished.** It needs a review, though not this second.

Terminal tabs make all three look the same. You have a few ways to fix that:

- **Only using Claude Code?** Run `claude agents`. It puts your background sessions on one screen, with groups such as "Needs input", "Working" and "Completed". It's a research preview, so expect it to change.
- **Mixing agents?** Use a tool that shows them together. That's what we're building, and I'll get to it below. There are others, and Step 3 matters more than which one you choose.
- **Not ready for a new tool?** Name each tab after its task, not its agent. "search" tells you something. "claude 3" doesn't.

Turn on notifications for questions and approvals whichever way you go. I'd think twice about turning them on for everything, because you'll start ignoring them.

### Cut down the questions

Fewer prompts means less waiting. If an agent asks permission for `npm test` every time, allow that command for the project. Keep the prompts for things you can't undo, such as pushing, deleting or running a migration.

## Step 4: Review in order, and merge one at a time

Agents write code faster than you can read it. Anthropic's own [course on parallel sessions](https://academy.claude.com/courses/ai-native-sdlc-playbook/parallel-sessions-and-subagents) puts it like this: "The practical ceiling is how many streams one person can review properly, so add sessions only while review is keeping up."

One rule helps more than any tool: **when something is finished, review it before you start something new.** Starting a task is fun and reviewing isn't, so finished work piles up. The longer it sits, the more the main branch moves and the less you remember.

For each finished branch:

1. Read the brief you wrote, so you're checking against what you asked for.
2. See what changed since the branch started: `git diff main...search`.
3. Look at the list of files first. A file that wasn't in the brief is the first thing to ask about.
4. Run the tests yourself.
5. Merge it, then bring the other branches up to date before you review them.

Don't skip step 5. Two branches can each pass their tests and still break when they're together, for example when one renames a function and the other adds a new call to it. Git won't report a conflict, because they changed different lines. Only running the tests after each merge will catch it.

When a branch is merged, clean up:

```sh
git worktree remove ../app-search
git branch -d search
```

Git refuses to remove a worktree that still has changed or untracked files, so this is safe to run. Don't add `--force` until you've looked at what's in there. Ignored files are the exception: a `.env` in that folder goes without a warning.

## So how many agents should you run?

Start with two. The same Anthropic course calls two or three sessions "a sensible starting point", and my logs agree: I had 13 sessions in a day and rarely kept even two busy.

Before you add another, ask:

- Is anything finished and still not reviewed?
- Has any agent been waiting for more than ten minutes?
- Can I say what every session is doing without looking?

If you don't like one of the answers, another agent will make it worse.

## How we do this in Drawa

I work on [Drawa](https://drawa.cc), a free, open-source app that runs coding agents side by side on a canvas in your browser. It's still early, and losing track of sessions is a big part of why we're building it.

![Two agent sessions side by side in Drawa, each connected to a window listing the files it read and edited](/blog/several-agents.png)

Each session is a card, and it can be Claude Code, Codex, OpenCode or Antigravity. These are the parts that help with the steps above:

- **You can see what each agent touched.** The files it read and edited sit next to its card. If two cards changed the same file, clicking it shows both sets of changes, labeled by session.
- **Questions come to you.** The tab title counts what's waiting, and you can get a notification when an agent finishes or needs an answer. Approvals show the diff on the card.
- **The brief stays next to the work.** Put a note beside the card, and group the two so they move together.

There's one thing it doesn't do yet. Every card works in the folder you opened, and Drawa won't create a worktree for you. For tasks that might collide, make the worktrees yourself and open a Drawa in each one, on its own port:

```sh
DRAWA_PORT=8766 drawa ../app-search
```

The Git window lists your worktrees, so you can check each branch from one place. You can [try the canvas in your browser](https://drawa.cc/play/) without installing anything, or see [everything it does](https://drawa.cc/features/).

If your problem is one agent running out of usage in the middle of a task, we wrote about [moving from Claude Code to Codex](/blog/claude-code-usage-limit-codex/) too.

## Common questions

### Can two coding agents work in the same folder?

Yes, if only one of them is editing. One agent can write while another reads the code and answers questions. Once both are editing, give each its own worktree.

### Can Claude Code and Codex work on the same project at the same time?

Yes. Make a worktree for each and start one agent in each folder. They work on separate branches, and you merge them like any others.

### Do more agents use up my limit faster?

Yes. Sessions on the same account draw from the same allowance, so three busy agents can use it roughly three times as fast as one, depending on the work. It's another reason to make sure they're doing something useful.

## How I measured this

I ran a script over the Claude Code session logs on my Mac, reading timestamps and message types. It counted 26 sessions, nearly all from December 23 to 26, 2026.

An agent counts as working from the moment I send a message until its last activity before my next one. I left out silent gaps of more than 15 minutes, because some of those were my laptop sleeping. That means a very long build could be undercounted, and helpers that an agent started by itself aren't counted separately.

It's one person's week, so don't treat 17% as a law. Your own number may be better. I'd still check it, because mine wasn't what I expected.

---

*Sources: Claude Code docs on [worktrees](https://code.claude.com/docs/en/worktrees) and [agent view](https://code.claude.com/docs/en/agent-view), the [git worktree manual](https://git-scm.com/docs/git-worktree), and Anthropic's [parallel sessions lesson](https://academy.claude.com/courses/ai-native-sdlc-playbook/parallel-sessions-and-subagents). Checked on December 26, 2026.*
