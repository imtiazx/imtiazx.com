export interface Experiment {
  id: string;
  title: string;
  when: string;
  body: string[];
  note?: string;
  media?:
    | { kind: "image"; src: string; widths: [number, number]; width: number; height: number; alt: string }
    | { kind: "video"; src: string; poster: string; width: number; height: number; alt: string };
}

export const experiments: Experiment[] = [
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
  {
    id: "mizan",
    title: "Mizan",
    when: "Cooking",
    body: ["Something about evaluation. That's all you're getting for now."],
  },
];
