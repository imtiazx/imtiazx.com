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
- The story: he breaks the world at the top, human hands hold it at the bottom.
  Dots are people, mesh is machines. Keep the words few.
- The headline comes first. The opening shape stays smaller and quieter than it.
- What the hands hold is a story, told by `lib/story.ts` with shapes from `lib/acts.ts`.
  The route stops at `HOLD`; the engines swap in the current act themselves.
- The number in the headline goes up with every `burst`. It starts at 1,729 on purpose.
- Captions for the hands sit in the copy, never on the hands.
- Every shape arrives facing the visitor, then swings slowly (`swing` in `lib/cosmos/route.ts`).
  A drag turns it, faster if the drag is faster. Vertical swipes never turn anything.
- Sound always fades before it stops, also when the tab closes (`lib/sound.ts`).
- One film at a time: every `<video>` takes a seat in `lib/screen.ts`, except the
  silent home reel, which has one screen of its own.
- The type grows on big monitors. `column()` in `lib/cosmos/bus.ts` must match
  the rule at the top of `app/globals.css`.
- Nothing that is only navigation stays on screen while the visitor is still.
- No labels in the opening. The moons have to explain themselves.
- Every page says where you are (`data-stop`) and where to go next (`NextStop`).
- Two columns line up everywhere: use `--halves`.
- Text never slides in sideways. It read as misaligned.
- Visitors should not have to type or click to see the best parts.
- Say agents, never robots: the work is software, not physical AI.
- Everything may be disturbed, and everything returns to its place. That is the
  message: distractions happen, the work still gets delivered.

## How the dots work

- `lib/formations.ts` describes every shape as positions for the same N points.
- `lib/cosmos/bus.ts` is the shared state. Sections write to it, the engine
  eases toward it.
- `lib/cosmos/gl.ts` is three.js with custom shaders: 51,870 points on capable
  devices, fewer if frames run late. Shapes are textures. One pass moves every
  point on its own spring, the next draws them.
- `lib/bodies.ts` builds the moons and moves them for both engines. All share one
  pace, so they never pile up. The bodies are nearly solid and drawn in two passes,
  behind the world and in front of it.
- The hands belong to the empty `.hands` box in the footer. Their place is `pin`ned,
  so they scroll with the page and never overlap another section.
- `lib/cosmos/route.ts` picks the shape: scrolling slides along `sequence`, longer
  jumps hop straight there.
- `lib/world.ts` times the opening: whole, straining, burst, rebuilt. It fires a
  `burst` event, which also knocks the word "break" in the headline.
- `lib/cosmos/flat.ts` is the 2D fallback with 1,729 points. Keep both in step.
- `?engine=gl` or `?engine=2d` forces one while testing.

## How the page comes apart

- Headings use `<Loose>`, which splits them into letters and keeps a normal label
  for screen readers.
- `lib/loose.ts` moves pieces with the CSS `translate` and `rotate` properties.
  Scroll effects use `transform`, so the two never fight.
- `mess()` fires a `mess` event. The dots and puzzle agents listen for it too. Clicking the world calls it.
- With reduced motion on, nothing moves.

## Gotchas

- Files in `/models` and `/fonts` are cached for a year. Changing one? Raise the
  `?v=` where it is loaded, or visitors keep the old one.
- `.panels` must stay flex. Sticky children of a grid only stick in their row.
- `PanelStack` scrolls covered panels back into view on keyboard focus.
- Changing the puzzle? `npm run check` proves it still has one answer.
- Mona Sans is subset to Latin, so symbols such as the rupee sign are missing.
- Avoid `tabular-nums`: this font switches to slashed zeros.
- `/lab` and the redirects in `next.config.mjs` keep old resume links alive.

## Commits

`type(scope): description`. Types: feat, fix, perf, refactor, docs, build, chore.
Releases are tagged `vMAJOR.MINOR.PATCH`.
