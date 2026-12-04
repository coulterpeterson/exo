## What this fork adds

This is a fork of [ankitvgupta/exo](https://github.com/ankitvgupta/exo). Everything below the
line is the upstream README; this section covers what is different here.

**Bring your own Anthropic endpoint.** Set a custom Anthropic API URL in Settings and in the
setup wizard — `http://`, localhost and private hosts are all accepted — so Exo can run against
a local proxy, a gateway, or an on-prem deployment instead of `api.anthropic.com`. Prompt
instructions are sent as the first user message rather than as a `system` prompt, which is what
CLI-bridge proxies expect (they substitute their own system prompt and discard yours).

**Choose the model behind each tier.** Settings → Agents → Models sets which model ID Haiku,
Sonnet and Opus send, with the models your endpoint lists offered beside each field. Every
feature follows it, including the agent's own subtasks. The defaults are the current Claude
models, so a retired model or a proxy that names models differently is a settings change rather
than a release. The per-feature tier choices moved there from the General tab.

**Instructions for each MCP server.** Every custom MCP server in Settings → Agents has its own
instructions box, telling the agent when and how to use that service — "before offering a sponsor
a date, check the video planner for open weeks", say. The text is added to the agent's system
prompt only while that server is configured, and it stays in your local settings rather than in
the code. Before the agent writes a draft without having used one of those services, it is
stopped once and told to check whether the instructions apply; the draft generator gets the same
rules, so it won't invent dates the agent didn't look up.

**Snooze that syncs to Gmail.** Snoozing moves the thread to an `Exo/Snoozed` label and out of
the inbox, then puts it back when the timer fires — so a thread snoozed on your desktop is also
gone from your phone. Gmail's own snooze isn't reachable through its API, so this is built from
ordinary labels. A snooze taken before this existed is left alone when it wakes.

**Bulk actions and Gmail labels.** Multi-select checkboxes with a bulk action bar (archive,
trash, read/unread, star, snooze, apply label, move to), Gmail label chips on rows and in the
message view, label sync on every refresh, an overflow menu, and tooltips throughout.

**Drafting that keeps up.** Auto-drafts are also written for threads in **Other** where you're
mid-conversation — you've already replied and the other party spoke last — because the
needs-reply verdict judges a single message and often reads "no" on a live negotiation. A new
reply reopens a thread the drafter previously passed on, and the model used to learn your
writing style from your edits is configurable per tier rather than pinned.

**Badge and notifications.** The dock badge counts unread conversations and new mail announces
itself — both scoped to **Priority only** by default, so the number and the popups mean "needs a
reply", not "something arrived". Switch either to all mail, or turn either off, in Settings →
General. Notifications stay quiet while you're actually in Exo, group into one summary past three
at a time, and open the thread when clicked. It all runs in the background process, so the count
stays right with the window closed.

**See where a link goes before you click it.** Hovering any link shows its real destination in
the bottom-left corner, the way a browser's status bar does, because a link's text can claim
anything. The host is shown in bold and never cut off, a lookalike Unicode host appears in its
`xn--` form, and in `https://paypal.com@evil.example` it's `evil.example` that's in bold.

**Drag files onto a message to attach them.** Dragging files from Finder over a reply or a new
message turns it into a drop zone. Images dropped there attach too; paste them or use the
toolbar's image button to put one in the body. A dropped folder is skipped.

**Fixes since the fork.**

- **Reply-To is honored.** Mailing lists and Google Groups rewrite `From` to the list address and
  put the real sender in `Reply-To`; replies used to go to the list and bounce. Now the reply
  target — in the compose pane, AI drafts, and Gmail draft sync alike — is `Reply-To` when the
  sender set one.
- **Mail moved into the inbox syncs.** "Not spam", restoring from Trash, or un-archiving in
  another client is a label change to Gmail, not a new message, and sync used to ignore it. It
  now fetches those, and Refresh also re-checks the newest 500 inbox messages for anything missed.
- **Recipient chips show the address.** `Name <email>` everywhere, so a wrong send target can't
  hide behind a familiar name.
- **Links always open in your browser.** A sender's `target="_top"` could navigate the app window
  to their site. Any navigation out of the app is now blocked and handed to the OS instead
  (still scheme-checked, still suppressed in test runs).
- **The agent tab follows the thread you're looking at.** It no longer shows — or sends follow-ups
  to — the last thread that had a task, and a task survives new messages arriving in its thread.
- **Agent replies stay in their thread.** Answering an open thread with a new standalone draft is
  refused; `generate_draft` takes recipient overrides instead, so a resend to a corrected address
  is still a reply.
- **No more "Something went wrong displaying this email."** The From selectors called a hook after
  an early return, so compose crashed once send-as aliases loaded. Lint now enforces the rule.
- **A custom drafter prompt can't switch drafting off.** The app appends the task itself — always
  draft, then list anything that needs your decision in the agent tab — so a prompt that only
  describes you no longer leaves the agent asking what to do.
- **Replies to agent drafts no longer bounce.** A draft whose recipient was stored as
  `Name <email>` was sent to `Name <"Name  email"@domain>` whenever the name was also known
  from the thread. The address handed to the mailer is now always the bare one.
- **Right-click works.** There was no context menu at all. Right-clicking a misspelled word now
  offers the spellchecker's corrections and Learn Spelling, plus cut/copy/paste in any text field
  and Copy on selected text.
- Background learners report their first failure instead of dying silently, and the log file rolls
  at local midnight instead of never.

---

<div align="center">

### Exo: Claude Code for your Inbox

[![GitHub stars](https://img.shields.io/github/stars/ankitvgupta/exo?style=flat&logo=github)](https://github.com/ankitvgupta/exo/stargazers)
[![GitHub release](https://img.shields.io/github/v/release/ankitvgupta/exo?style=flat&logo=github)](https://github.com/ankitvgupta/exo/releases)
[![License](https://img.shields.io/github/license/ankitvgupta/exo?style=flat)](LICENSE)
[![Download DMG](https://img.shields.io/github/v/release/ankitvgupta/exo?label=Download%20.dmg&logo=apple&style=flat-square)](https://github.com/ankitvgupta/exo/releases/latest)

<br />

Exo is Claude Code for your Inbox. It's an open source, AI-native desktop email client. <br />
Built with Electron, React, TypeScript, and Tailwind CSS.

<br />

[**Download for macOS**](https://github.com/ankitvgupta/exo/releases/latest) &nbsp;&bull;&nbsp; [Documentation](https://exo.email) &nbsp;&bull;&nbsp; [Changelog](https://github.com/ankitvgupta/exo/releases)

<br />

<img width="1200" alt="Exo" src="docs/images/readme-hero.png" />

</div>


# Exo

[![Download DMG](https://img.shields.io/github/v/release/ankitvgupta/exo?label=Download%20.dmg&logo=apple&style=flat-square)](https://github.com/ankitvgupta/exo/releases/latest)

An open source, AI-native desktop email client. Built with Electron, React, TypeScript, and Tailwind CSS.

Exo treats AI as a first-class citizen — not a bolted-on feature. Every email gets analyzed, prioritized, and optionally drafted before you even open it. The goal is zero cognitive load: open your inbox and everything is already handled or ready to send.

## Getting Started 

You can click the "Download .dmg" button above to download a Mac app that is ready for configuration. All you need to provide is Gmail API information (it has instructions) and an Anthropic API Key. If you're a developer, see the instructions at the bottom, or ask Claude Code to figure it out. 

## Features

### AI-Powered Email

- **Automatic triage** — Claude analyzes every incoming email and assigns a priority (high / medium / low / skip), so your inbox is pre-sorted by what actually matters
- **Smart draft generation** — AI-generated reply drafts that consider thread context, sender background, and your writing style. Drafts are generated in the background so they're ready when you open a thread
- **Draft refinement** — iteratively improve any draft with natural language feedback ("make this shorter", "more formal", "add the pricing details")
- **Writing style learning** — the system extracts style samples from your sent mail and uses few-shot examples so drafts sound like you, not a chatbot
- **Sender lookup** — automatic web search via Claude to surface sender context (role, company, LinkedIn) in a sidebar panel
- **Draft-edit learning** — when you edit an AI draft before sending, Exo extracts your preferences and applies them to future drafts
- **Archive-ready detection** — identifies threads that are conversationally complete and can be safely archived
- **Reminder detection** — recognizes Boomerang/reminder service emails and traces back to the original sender


https://github.com/user-attachments/assets/1e5d1e33-c46d-4519-aae5-e00aed8dda6b


### Agent System

- **Cmd+J agent palette** — ask Claude to do anything with the current email: draft a reply, look something up, forward with context. Agent traces are displayed in a sidebar tab
- **Agent tools** — the agent can read emails, read/update drafts, search Gmail, and forward messages
- **Per-email agent tasks** — each email can have its own running agent task, visible in the sidebar
- **Follow-up conversations** — continue talking to the agent about a specific email across multiple turns
- **Agent-to-agent communication** — Exo's built-in Claude agent can delegate to external agents you bring. Register a third-party agent (like [OpenClaw](https://openclaw.com)) or one internal to your company, and the Exo agent will automatically call out to it when it needs domain-specific information. For example, if you register your company's internal knowledge agent, the Exo agent can ask it "what's the status of the Acme deal?" while drafting a reply, without you having to switch tools



https://github.com/user-attachments/assets/442f5320-2bec-4348-937d-48ad2100552e



### Memory System

- **Priority memory** — learns from your classification overrides. Reclassify a sender as high priority and Exo remembers for all future emails from them
- **Persistent AI memories** — the AI accumulates memories about your preferences, contacts, and workflows that persist across app updates. Memories are scoped (per-sender, per-topic) with configurable caps
- **Steerable behavior** — add memories that direct the agent's behavior. For example: "for emails from Acme Corp, check the #acme-deals Slack channel for context", or "when drafting to investors, use a formal tone and always include our latest metrics from the dashboard"
- **Memories tab** — view, search, and manage all stored memories in Settings. Memories display their source (auto-learned from edits, priority overrides, or manually added)

### Extensions & Agent Providers

- **Bundled extensions** — ship with the app, statically imported at build time
- **Private extensions** — discovered at build time via `import.meta.glob`, auto-registered. Use this to add proprietary extensions for your team without forking
- **Runtime-installable extensions** — install/uninstall extensions without rebuilding the app
- **Custom agent providers** — extensions can register their own AI agent providers. Build an agent that talks to your company's internal APIs, knowledge bases, or tooling, package it as an extension, and it appears in the Cmd+J palette alongside the built-in Claude agent. The Exo agent can also sub-delegate to your agent provider, so your internal agents participate in the conversation automatically when relevant
- **Extension authentication** — extensions can require auth, with banner UI and onboarding integration
- **Sidebar panels** — extensions can add custom sidebar tabs scoped to specific emails (e.g., show CRM data, support ticket status, or deal context alongside the email)
- **MCP server support** — configure custom MCP servers that agents can use as tool providers

### Inbox Organization

- **Split inbox** — Priority, Other, and custom split tabs that categorize emails automatically
- **Split import** — import your existing inbox splits
- **Snoozed tab** — snooze emails to reappear later with natural language time input ("tomorrow morning", "next Monday")
- **Sent mail view** — dedicated view for sent emails
- **Archive-ready view** — one-click batch archive for threads the AI has determined are complete
- **Chronological sorting** with newest-first or oldest-first

### Email Composition

- **Rich text editor** — ProseMirror-based compose with formatting toolbar
- **`@`mention autocomplete** — type `@` or `+` in the compose body to mention someone and auto-add them as CC
- **CC/BCC fields** — collapsible, with full autocomplete from contact history
- **Email signatures** — create and manage multiple signatures, auto-appended to outgoing mail
- **Inline reply** — reply directly below any message in a thread, not just the latest one
- **Reply-all default** — reply-all is the default action, matching how most professional email works
- **Forward with threading** — forwards stay in the original thread via In-Reply-To header merging
- **Drag-and-drop recipients** — reorder recipient chips between To/CC/BCC
- **Instant Intro** — compose introductions between contacts with a single command
- **Scheduled send** — "send later" with time picker
- **Undo send** — configurable delay window to cancel outgoing messages (Cmd+Z)
- **Inline images** — paste or insert images directly in the email body
- **Attachments** — download, preview, and forward attachments. Compose with file attachments

### Keyboard-Driven

- **Fast shortcuts** — j/k navigation, e to archive, # to trash, s to star, u to mark unread, g-prefix navigation (g+i inbox, g+d drafts, g+t trash, g+s starred)
- **Gmail bindings** — optional Gmail-standard keybindings, toggleable in settings
- **Arrow key navigation** — up/down to navigate, enter to open
- **Cmd+K command palette** — fuzzy search across all app actions
- **Tab cycling** — backtick/tilde to cycle through inbox split tabs
- **Batch selection** — Cmd+click, Shift+click, Shift+J/K for multi-select with bulk archive/trash/star

### Multi-Account

- **Multiple Gmail accounts** — OAuth authentication with per-account tokens
- **Instant account switching** — switch accounts without re-fetching from the API
- **Per-account sync state** — each account syncs independently with its own history ID
- **Cross-account isolation** — splits, snooze timers, and agent tasks are scoped per-account

### Sync & Performance

- **Background sync** — incremental sync via Gmail History API every 30 seconds
- **Offline support** — queue sends and actions when offline, execute when back online
- **Optimistic UI** — archive, trash, star, and mark-unread update instantly, roll back on failure
- **Undo for everything** — undo archive, trash, star, unstar, snooze, and mark-unread
- **LRU HTML cache** — sanitized email HTML is cached for instant thread navigation
- **Sync buffering** — background sync updates are batched to prevent UI jank during navigation
- **Image prefetching** — images in opened emails are prefetched for instant rendering

### Search

- **Hybrid search** — local FTS5 full-text search combined with Gmail API remote search for exhaustive results
- **Threaded results** — search results display as threads, not individual messages
- **Infinite scroll** — paginated search results with automatic loading

### Calendar

- **Calendar sidebar** — day view with events extracted from your Google Calendar
- **Multi-account calendars** — syncs calendars from all connected accounts
- **Per-calendar visibility** — toggle individual calendars on/off

### Executive Assistant Integration

- **Scheduling detection** — CalendaringAgent identifies emails that involve scheduling
- **Auto-CC** — automatically CC your EA on scheduling-related emails
- **Deferral language** — drafts include text deferring scheduling to your assistant
- **Configurable** in Settings → Executive Assistant tab

### Desktop Integration

- **Auto-update** — checks for updates daily with download progress, supports pre-release channels
- **Default mail app** — register as the system default mail handler (mailto: protocol)
- **macOS native** — hidden titlebar with traffic light buttons, code-signed and notarized
- **Dark mode** — class-based theme toggle with smart inversion for email content
- **Inbox density** — comfortable, default, and compact density settings
- **PostHog analytics** — opt-in analytics with session replay for debugging (no PII)
- **Bug reporting** — built-in bug report system

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Set API Key

```bash
export ANTHROPIC_API_KEY=your_key_here
```

### 3. Run

```bash
npm run dev
```

### Demo Mode (no API keys needed)

```bash
npm run dev:demo
```

## Commands

```bash
npm run dev          # Start dev server
npm run dev:demo     # Demo mode with fake data
npm run build        # Production build
npm test             # Run all tests
npx tsc --noEmit     # Type check
```

## Configuration

All config lives under `~/Library/Application Support/exo/` on macOS.

See [CLAUDE.md](CLAUDE.md) for architecture details and data flows.
