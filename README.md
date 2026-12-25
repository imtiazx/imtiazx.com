# imtiazx.com

The portfolio of Imtiaz (imtiazx), data and AI consultant.

The site is one field of dots that keeps changing its mind. It opens as a glass
world of connected ideas with eight small mesh moons, one for each thing Imtiaz
cares about. It gets built, cracks, bursts open and gets built again, then turns
into a bell curve, a network, a human brain, two cubes that Ramanujan would
recognize and a galaxy. Every page ends with two human hands holding ten strings.
On them hangs a story that starts as a single dot and becomes a universe, DNA, a
brain, a neural network, a chip, a bitcoin, a market and a lock. The strings can be
played. Press and hold to crush it all back into a dot, then let go. All 51,870 dots are on their own springs,
solved on the graphics card, with a 2D fallback for devices without one.

Nothing needs typing or clicking. Moving the pointer lifts the glass, nudges
the letters and flings the moons around, and everything finds its way back.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # production build, also checks types
npm run check      # blocks emails and secrets, and proves the puzzle has one answer
```

There are no environment variables. Runtime dependencies are Next.js, React and three.js.

## Update the content

Everything you would want to edit is in `content/`. No component holds copy
about projects, jobs or results.

| To change | Edit |
|---|---|
| Name, role, social links, closing message | `content/site.ts` |
| The opening sequence | `content/roles.ts` |
| Day job | `content/dayjob.ts` |
| The puzzle | `content/puzzle.ts` |
| Hobby projects and case studies | `content/work.ts` |
| Films, on the home page, project pages and the Lab | `content/films.ts` |
| Years, and everything on the resume | `content/career.ts` |
| Certificates, competitions | `content/record.ts` |
| Lab | `content/lab.ts` |
| Mizan, at `/lab/mizan` | Its own repository, [imtiazx/mizan](https://github.com/imtiazx/mizan). A rewrite in `next.config.mjs` passes that address on, so nothing here may start with `/lab/mizan` |

### Add a film

Give it a one word name, for example `torquelens`, and save three files in
`public/films/`:

- `torquelens-loop.mp4`: about ten silent seconds for the home page, under 3 MB
- `torquelens.mp4`: a cut of 20 to 40 seconds with sound, under 15 MB
- `torquelens-poster.webp`: one good frame, 1600 px wide

Then add an entry in `content/films.ts`. The full film stays on Twitter. A film
without a `post` simply has no Twitter link. A project page picks up the film with
the same id. In the Lab, set `film` on the entry in `content/lab.ts`.

Visitors on data saver or reduced motion get the poster and a play button.

### Add an act for the hands

Add a recipe to `lib/acts.ts` and its name and line to `content/story.ts`, in the
same place in both lists. At most 640 triangles.

### Add a stop to the route

The name next to the logo and the dots on the right come from the page itself.
Put `data-stop="Name"` on any section and it joins the route.

### Add an image

Images are resized ahead of time. Save two WebP files named
`name-900.webp` and `name-1600.webp`, then list both widths in the content file.

## How it is built

| Path | What it does |
|---|---|
| `lib/formations.ts` | The shapes the dots can take |
| `lib/world.ts` | The opening shape, and the timing of its build and break |
| `lib/bodies.ts` | The eight moons: neural network, blockchain, shield, lens, gear, terminal, fork and chip |
| `lib/acts.ts` | The nine shapes the hands hold |
| `lib/story.ts` | Runs them: timing, strings, press and hold |
| `lib/screen.ts` | Lets only one film play at a time |
| `lib/hands.ts` | The two hands at the end of every page |
| `lib/cosmos/` | The engine: three.js, the 2D fallback, and the state they share |
| `lib/loose.ts` | The spring physics for headlines, buttons and everything else |
| `lib/bots.ts` | The puzzle's agents, modelled in code. `lib/bot2d.ts` is the flat version |
| `lib/sound.ts` | Optional generated sound, silent until asked |
| `public/models/brain.bin` | The brain surface, 26,000 triangles |
| `public/models/hands.bin` | One hand, 9,256 triangles. The other is its mirror image |
| `public/models/hypercar.bin` | The TorqueLens car, packed layer by layer |
| `components/` | One file per section |
| `app/` | Routes: `/`, `/work/[slug]`, `/lab`, `/resume` |

The typeface is Mona Sans by GitHub, under the SIL Open Font License
(`public/fonts/OFL.txt`), subset to Latin.

## Credits

The brain is simplified and repacked from two research templates. The cortex is
fsaverage5, an average of 40 people, distributed with
[FreeSurfer](https://surfer.nmr.mgh.harvard.edu/). The cerebellum and stem come
from the [ICBM 152 atlas](https://nist.mni.mcgill.ca/icbm-152-nonlinear-atlases-2009/),
Montreal Neurological Institute, McGill University. Keep
`public/models/brain-license.txt` next to the model: both licenses ask for it.

The hands are posed and smoothed from the generic hand in
[WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles),
MIT License, kept in `public/models/hands-license.txt`. The LinkedIn, Twitter,
GitHub and Kaggle icons are from [Font Awesome Free](https://fontawesome.com), CC BY 4.0.
