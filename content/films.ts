// Clips shown on the home page.
//
// To add a film:
//   1. Put the video in public/films/, for example torquelens.mp4
//      (H.264 MP4, 1080p, ideally under 25 MB).
//   2. Set `src` below to its path.
// Until `src` is set, the frame shows its poster and `soon`.
// Set `published` to false to hide an entry completely.

export interface Film {
  id: string;
  title: string;
  line: string;
  src: string | null;
  soon?: string;
  poster: string;
  posterAlt: string;
  published: boolean;
}

export const films: Film[] = [
  {
    id: "torquelens",
    title: "TorqueLens",
    line: "A car, a galaxy of complaints about it, and a graph of who to blame.",
    src: "/films/torquelens.mp4",
    poster: "/films/torquelens-poster.webp",
    posterAlt: "A wireframe hypercar lifted apart into glowing layers.",
    published: true,
  },
  {
    id: "accenova",
    title: "Accenova",
    line: "An agent goes shopping. Fifteen attackers try to help.",
    src: null,
    soon: "Clip in the edit",
    poster: "/work/accenova-lab-1600.webp",
    posterAlt: "The Accenova security lab with its eight payment checkpoints.",
    published: true,
  },
];
