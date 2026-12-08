# Honest Game — Engineering Rules
- Stack: Next.js (App Router), TypeScript, Tailwind CSS, Drizzle ORM, Supabase (Postgres + Auth), IGDB API.
- Code Style: Clean, modular components. Write self-documenting code with no inline comments.
- Scope Discipline: Only create or modify the files explicitly listed in the prompt. Never rewrite unrelated files.
- Verification: Run `npm run build` or type-check before finishing any task.
- Handoff: At the end of every prompt, update `STATE.md` (keep under 30 lines) with active routes, DB tables, and current status.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

- Apple Design Skill: For all UI design, layout, styling, and frontend review tasks, follow `.agents/skills/apple-design/SKILL.md` and consult relevant files in `.agents/skills/apple-design/references/hig/` (translating Apple HIG principles cleanly into Next.js + Tailwind CSS).

<!-- END:nextjs-agent-upgrade -->
