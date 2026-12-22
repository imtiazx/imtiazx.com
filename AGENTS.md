# AGENTS.md

Rules for anyone, human or not, changing imtiazx.com.

## Goal

Visitors should smile, play, and then trust Imtiaz with serious AI work.

## Hard rules

- No email address or phone number anywhere, including commits. Contact is
  LinkedIn, Twitter, GitHub and Kaggle. It is always called Twitter here, never X.
- No invented content: no fake quotes, metrics, posts or ranks. Simulated or
  fictional things say so next to them.
- Hobby projects are always labeled as hobbies. Never imply that they are
  employer or client work.
- No em-dashes. No emojis.
- Facts and copy live in `content/`.
- Run `npm run check` and `npm run build` before calling anything done.
- Never commit or push for Imtiaz, and never add a co-author line.

## Voice

Dry, warm and self-aware. One joke per block at most, and the point must survive
if the joke is removed. The resume stays straight.

## Design

- One idea: the same dots, changing their mind about what to be. The galaxy is
  the star of the opening and stays faint behind text everywhere else.
- Mona Sans only, using its width axis.
- Apricot by day, deep space by night. Tokens are at the top of
  `app/globals.css`. The project panels carry their own colors.
- Menu labels and roles are one word each.
- Everything may be disturbed, and everything returns to its place. That is the
  message: distractions happen, the work still gets delivered.

## How the dots work

- `lib/formations.ts` describes every shape as positions for the same N points.
- `lib/cosmos/bus.ts` is the shared state. Sections write to it, the engine
  eases toward it.
- `lib/cosmos/gl.ts` is three.js with custom shaders: 51,870 points on capable
  devices, fewer if frames run late. Shapes are textures. One pass moves every
  point on its own spring, the next draws them.
- `lib/cosmos/route.ts` picks the shape: scrolling slides along `sequence`, the
  terminal hops through `bus.guest`.
- `lib/cosmos/flat.ts` is the 2D fallback with 1,729 points. Keep both in step.
- `?engine=gl` or `?engine=2d` forces one while testing.

## How the page comes apart

- Headings use `<Loose>`, which splits them into letters and keeps a normal label
  for screen readers.
- `lib/loose.ts` moves pieces with the CSS `translate` and `rotate` properties.
  Scroll effects use `transform`, so the two never fight.
- `mess()` fires a `mess` event. The dots and robots listen for it too.
- With reduced motion on, nothing moves and the terminal says so.

## Gotchas

- `.panels` must stay flex. Sticky children of a grid only stick in their row.
- `PanelStack` scrolls covered panels back into view on keyboard focus.
- Changing the puzzle? `npm run check` proves it still has one answer.
- Mona Sans is subset to Latin, so symbols such as the rupee sign are missing.
- Avoid `tabular-nums`: this font switches to slashed zeros.
- `/lab` and the redirects in `next.config.mjs` keep old resume links alive.

## Commits

`type(scope): description`. Types: feat, fix, perf, refactor, docs, build, chore.
Releases are tagged `vMAJOR.MINOR.PATCH`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
