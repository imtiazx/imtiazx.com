// The puzzle on the home page.
//
// It is a small case of system-level diagnosis: finding faulty machines using
// only the machines' opinions of each other (Preparata, Metze and Chien, 1967).
// scripts/check-content.mjs proves that exactly one answer fits.

export const agents = ["Zed", "Momo", "Pip", "Rook", "Gus", "Iris", "Nova"] as const;

/** [who is speaking, who they are talking about, whether they call them broken] */
export const verdicts: [number, number, boolean][] = [
  [0, 3, false],
  [0, 4, true],
  [1, 5, false],
  [1, 2, false],
  [2, 0, true],
  [2, 5, false],
  [3, 4, true],
  [3, 6, false],
  [4, 1, false],
  [4, 5, false],
  [5, 3, true],
  [5, 0, true],
  [6, 4, true],
  [6, 0, false],
];

export const LIMIT = 3;
export const answer = [0, 3, 6];

/** The reasoning, one step per screen. `path` lights up those verdicts. */
export const proof: { text: string; path: [number, number][]; broken: number[]; clear: number[] }[] = [
  {
    text: "Forget the complaints. Follow the compliments. Gus says Momo works. Momo says Pip works. Pip says Iris works.",
    path: [[4, 1], [1, 2], [2, 5]],
    broken: [],
    clear: [],
  },
  {
    text: "Now suppose Iris is broken. Then Pip was wrong about her, so Pip is broken. Then so is Momo. Then so is Gus. That makes four, and at most three are broken. So Iris works.",
    path: [[4, 1], [1, 2], [2, 5]],
    broken: [],
    clear: [5],
  },
  {
    text: "Iris works, so Iris is right. She says Zed and Rook are broken.",
    path: [[5, 0], [5, 3]],
    broken: [0, 3],
    clear: [5],
  },
  {
    text: "Nova said Zed was fine. He isn't, so Nova is broken too, and nobody had said a word about her. That is three. Everyone else works, even Gus, the most accused agent in the room.",
    path: [[6, 0]],
    broken: [0, 3, 6],
    clear: [1, 2, 4, 5],
  },
];
