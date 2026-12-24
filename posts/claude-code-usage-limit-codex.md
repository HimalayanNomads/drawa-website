---
title: "Hit your Claude Code usage limit? Finish the task in Codex"
description: "Claude Code stopped mid-task on a usage limit. How to check your reset time, when switching models helps, and three ways to carry on in Codex."
slug: claude-code-usage-limit-codex
date: 2026-12-24
author: Samir Kattel
authorUrl: https://github.com/probablysamir
image: /blog/usage-limit-fallback.jpg
---

```text
You've hit your session limit · resets 3:45pm
```

It's 1:10pm. Claude has written the rate limiter and wired it into your login route. It hasn't written a single test, and you were hoping to ship this before lunch was over.

You can wait, or you can hand the job to Codex. The hard part of handing it over is that Codex wasn't there. It doesn't know what you asked for, what's finished, or which idea you turned down an hour ago.

Here's the short version:

| Your situation | What to do |
|---|---|
| Resets within the hour | Wait |
| Only the Opus or Sonnet limit | Switch model with `/model` |
| Long task, lots of discussion | Bring the chat over with `/import` |
| Small task | Write a five-line handoff note |
| This happens every week | Set up a fallback before the next one |

## First, check that you're really stuck

Run `/usage` in Claude Code. It shows your plan limits and when they reset. The message you got matters too:

| Message | Does `/model` help? |
|---|---|
| You've hit your session limit | No, it's shared by all models |
| You've hit your weekly limit | No, it's shared by all models |
| You've hit your Opus limit | Yes, pick a model that isn't Opus |
| You've hit your Sonnet limit | Yes, pick a model that isn't Sonnet |

If it's the Opus or Sonnet limit, change model and close this tab. You're done. If you've hit both, try Haiku. If the session or weekly limit is gone too, no model will get you back in.

## If the reset is soon, go make coffee

Since version 2.1.234, Claude Code can wait in the open session and pick the task back up after the reset. This works when you're signed in with a Claude subscription. Leave the terminal open and make sure your laptop doesn't go to sleep.

You can also pay to continue. `/usage-credits` opens the billing settings for your account, or asks your admin if you're on a team plan.

A 40 minute wait isn't worth a handoff. A weekly limit that resets on Tuesday probably is.

## Before you switch, look at the diff

Claude doesn't always stop at a tidy place. It may have added the import and not the function it imports. Run this first:

```sh
git status
git diff
```

If the half-finished work is worth keeping, commit it to a branch. Then whatever Codex does next shows up as a separate change, and you can throw it away without losing Claude's part.

Close the Claude Code session too, or at least cancel the wait. Otherwise it can wake up at 3:45 and start editing the same files as Codex.

## Option 1: import the chat with /import

Codex can import from Claude Code directly:

1. Open Codex in your project and type `/import` while it's idle.
2. Choose **Claude Code**.
3. Select the setup, project files and chats you want.
4. Review what came across, then carry on.

The CLI takes up to 50 chats from the last 30 days. It can also bring your instruction files, skills, hooks and MCP servers. OpenAI's docs suggest reviewing hooks, permissions and MCP servers that need a login, because they may not behave the same way in Codex.

This is the best choice when the conversation is long and the reasoning in it matters. It's more than you need for a ten minute fix.

## Option 2: write a short handoff note

Our login route doesn't need a whole chat history. Start a fresh Codex session and tell it what it can't see from the code:

```text
Another agent started this task and stopped partway.

Goal: rate limit the login route to 5 attempts per minute per email.
Done: src/rateLimit.js exists and login.js calls it.
Left: tests for the limit, and for the reset after a minute.
Don't: add a dependency. We said no to Redis, keep this in memory for now.

Read git diff before you change anything.
```

Don't skip the "Don't" line. Codex can read the diff and work out what was done. Nothing in the diff says you already turned down Redis, so it may well suggest Redis.

If you want the whole conversation as well, run `/export handoff.txt` in Claude Code to save it as plain text. Point Codex at the file, and delete it before you commit.

### Give both agents the same project rules

Codex reads `AGENTS.md`. If your rules live in `CLAUDE.md`, you can tell Codex to use that when there's no `AGENTS.md`. Add this to `~/.codex/config.toml`:

```toml
project_doc_fallback_filenames = ["CLAUDE.md"]
```

It takes a minute, and it's easier to do before you run out than after.

## Option 3: pick a fallback before you run out

I work on [Drawa](https://drawa.cc), a free, open-source app that runs coding agents side by side on a canvas in your browser. We added a fallback setting because nobody wants to write a handoff note at the exact moment they've been cut off.

You choose a fallback model for a session. When Claude Code reports a usage limit, Drawa continues the conversation with Codex in the same folder. It works from Codex to Claude too.

![A Drawa session in a demo project: Claude reaches its usage limit and the conversation continues with Codex](/blog/usage-limit-fallback.jpg)

What happens next depends on where Claude stopped:

- **It hadn't used any tools yet.** Drawa sends your last message to Codex for you.
- **It had already read files, run commands or made edits.** Drawa doesn't resend anything. It offers your prompt back as a draft, with a note to inspect the current work first.

There are limits to know about. Codex gets the most recent part of the visible conversation, about 12,000 characters, so a decision from three hours ago may not make it. You need both CLIs installed and signed in. Drawa also doesn't move you back when Claude resets. Codex keeps the session, and Claude becomes the backup.

It runs on macOS and Linux:

```sh
curl -fsSL https://raw.githubusercontent.com/HimalayanNomads/drawa/main/install.sh | sh
```

The code is [on GitHub](https://github.com/HimalayanNomads/drawa).

## Common questions

### Does /clear reset the Claude Code usage limit?

No. `/clear` starts a new conversation. Your usage and your reset time stay the same.

### Can Codex open a Claude Code session?

It can import recent ones with `/import`. The original stays in Claude Code, so you can go back to it later.

### Will I lose my work when I hit the limit?

No. Edits that were already saved are still in your files. The risk is a half-finished change, which is why it's worth running `git diff` first.

---

*Sources: Claude Code docs on [costs and limits](https://code.claude.com/docs/en/costs), [error messages](https://code.claude.com/docs/en/errors), [interactive mode](https://code.claude.com/docs/en/interactive-mode) and [commands](https://code.claude.com/docs/en/commands). Codex docs on [importing](https://learn.chatgpt.com/docs/import) and [AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md). Checked on December 24, 2026.*
