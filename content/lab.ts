export interface Experiment {
  id: string;
  title: string;
  when: string;
  body: string[];
  note?: string;
  /** Plays a film from content/films.ts across the full width. */
  film?: string;
  /** Where to read more on this site. */
  more?: { label: string; href: string; /** Served by another project on this domain, so a normal link. */ outside?: boolean };
  media?:
    | { kind: "image"; src: string; widths: [number, number]; width: number; height: number; alt: string }
    | { kind: "video"; src: string; poster: string; width: number; height: number; alt: string };
}

export const experiments: Experiment[] = [
  {
    id: "mizan",
    title: "Mizan",
    when: "New, December 2026",
    body: [
      "It worked in the demo. Would you sign for it? Mizan is Arabic for a balance scale, and a lab where you find out.",
      "The first book is about a car that goes dark for two seconds and behaves perfectly in the workshop. Understand the problem, build the AI that finds the fault, attack it, launch it, and keep it alive for a year.",
    ],
    note: "A hobby project. The companies and the AI are simulated. The maths is real.",
    more: { label: "Open Mizan", href: "/lab/mizan", outside: true },
    media: {
      kind: "image",
      src: "/lab/balance",
      widths: [700, 1400],
      width: 1400,
      height: 788,
      alt: "A brass balance scale. One good demo on the left, six pieces of evidence on the right.",
    },
  },
  {
    id: "torquelens",
    title: "TorqueLens",
    when: "In development, 2026",
    body: [
      "What if a car could show you everything that has ever gone wrong with it? Pull it apart and each complaint glows on the part it came from.",
      "Then the same complaints drift into a galaxy, where similar faults find each other, and settle into a graph of parts, platforms and suppliers.",
    ],
    note: "A hobby project. The car, the brand and every fault are made up.",
    film: "torquelens",
    more: { label: "How TorqueLens works", href: "/work/torquelens" },
  },
  {
    id: "printline",
    title: "Printline",
    when: "In development, 2026",
    body: [
      "One number can move a market in seconds. In November, US core inflation landed exactly on forecast. Fifty minutes later, gold and Bitcoin were both down more than 0.8%.",
      "Printline replays that release minute by minute, then lets you ask what a different number would have done.",
    ],
    note: "A hobby project, first shown in the MEXC TradFi Hub content campaign. The November replay uses real prices. Current prices are demo and the what-if is simulated. Not financial advice.",
    film: "printline",
  },
  {
    id: "altseason",
    title: "Altseason",
    when: "Personal research, December 2026",
    body: [
      "A viral chart said altcoins were having their moment. So I checked 99 of the biggest ones over 90 days. 88 had lost money.",
      "59 of them still beat Bitcoin, mostly by falling less. Same data, very different headline.",
    ],
    note: "Data as of 22 December 2026, from CoinMarketCap, CoinGecko, DefiLlama and others named in the film. Not financial advice.",
    film: "altseason",
  },
  {
    id: "pre-prompt",
    title: "Pre-Prompt",
    when: "2022",
    body: [
      "Made with StyleGAN and early diffusion guided by CLIP, back when you had to beg a model for a recognizable face.",
      "It was picked for the Shine@AI townhall and played to more than 1,000 people, some of whom were awake.",
    ],
    note: "The original post is on my Instagram, which is private. No need to follow me. The whole thing plays right here.",
    media: {
      kind: "video",
      src: "/lab/pre-prompt-2022.mp4",
      poster: "/lab/pre-prompt-poster.webp",
      width: 720,
      height: 404,
      alt: "Pre-Prompt, an AI-generated motion piece from 2022.",
    },
  },
  {
    id: "dancing-woman",
    title: "Dancing Woman",
    when: "May 2022",
    body: [
      "One of my first pieces with AI. ChatGPT was still six months away, and explaining this to family took a whole dinner.",
    ],
    media: {
      kind: "image",
      src: "/lab/dancing-woman",
      widths: [700, 1200],
      width: 1228,
      height: 735,
      alt: "An early AI-generated image of a dancing figure surrounded by color.",
    },
  },
  {
    id: "on-chain",
    title: "On-chain research",
    when: "Since 2018",
    body: [
      "Years of reading crypto protocols: token design, unlock schedules, on-chain activity and early testnets. It taught me to distrust a beautiful story with no data behind it. Useful training for AI, as it turned out.",
    ],
  },
];
