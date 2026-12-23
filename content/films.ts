// Every film on the site. Each has one name and one short line.
//
// `loop`  a silent ten second cut, played on the home page
// `cut`   a longer cut with sound, played on the project page or in the Lab
// Both live in public/films/ next to `<id>-poster.webp`. The full film stays on
// Twitter, so the site stays fast.
// Set `published` to false to hide a film everywhere.

export interface Film {
  id: string;
  title: string;
  /** Always shown under the title. */
  line: string;
  status: string;
  /** Where on this site the longer cut lives. */
  page: string;
  /** The full film. Leave it out if there is no post yet. */
  post?: string;
  posterAlt: string;
  published: boolean;
}

export const films: Film[] = [
  {
    id: "torquelens",
    title: "TorqueLens",
    line: "A car, a galaxy of complaints about it, and a graph of who to blame.",
    status: "In development",
    page: "/work/torquelens",
    post: "https://x.com/Web3Gen0/status/2135049249889067061",
    posterAlt: "A wireframe hypercar lifted apart into glowing layers.",
    published: true,
  },
  {
    id: "accenova",
    title: "Accenova",
    line: "An agent goes shopping. Twenty-two attackers try to help.",
    status: "Hackathon entry",
    page: "/work/accenova",
    posterAlt: "Eight glowing checkpoints that every payment has to pass.",
    published: true,
  },
  {
    id: "printline",
    title: "Printline",
    line: "One inflation number lands. This shows what gold, Bitcoin and oil did next, minute by minute.",
    status: "In development",
    page: "/lab#printline",
    post: "https://x.com/Web3Gen0/status/2135430925614027046",
    posterAlt: "A price chart replaying the minutes after an inflation release.",
    published: true,
  },
  {
    id: "altseason",
    title: "Altseason",
    line: "Everyone said altcoins were winning. I checked 99 of them. 88 had lost money.",
    status: "Personal research",
    page: "/lab#altseason",
    post: "https://x.com/Web3Gen0/status/2135617007601197540",
    posterAlt: "Three walls of falling prices for Ethereum, Bitcoin and Solana.",
    published: true,
  },
];

export const getFilm = (id: string) => films.find((f) => f.id === id && f.published);
