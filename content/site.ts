// Identity and links. There is deliberately no email address or phone number
// anywhere in this repository. scripts/check-content.mjs enforces that.

export const site = {
  url: "https://imtiazx.com",
  name: "Imtiaz",
  fullName: "Mohammad Imtiaz Ahmed Mollah",
  handle: "imtiazx",
  role: "Data and AI Strategy Consultant",
  employer: "Accenture",
  location: "Kolkata, India",
  /** The browser tab. Short, because tabs are. */
  title: "I break AI so you don’t have to",
  /** The browser tab, while somebody is looking at another one. */
  away: "Come back. The AI is unsupervised.",
  /** When the site is shared. */
  shared: "My AI works. I only broke it 1,729 times.",
  description:
    "Imtiaz is a data and AI consultant. By day he builds agents for engineering teams. By night he builds things like this.",
} as const;

export interface Channel {
  id: "linkedin" | "twitter" | "github" | "kaggle";
  name: string;
  handle: string;
  url: string;
  use: string;
}

export const channels: Channel[] = [
  {
    id: "linkedin",
    name: "LinkedIn",
    handle: "in/imtiazx",
    url: "https://www.linkedin.com/in/imtiazx",
    use: "For work, roles and grown-up conversations",
  },
  {
    id: "twitter",
    name: "Twitter",
    handle: "@Web3Gen0",
    url: "https://x.com/Web3Gen0",
    use: "For demos, opinions and 2 a.m. builds",
  },
  {
    id: "github",
    name: "GitHub",
    handle: "imtiazx",
    url: "https://github.com/imtiazx",
    use: "For reading my code and judging me quietly",
  },
  {
    id: "kaggle",
    name: "Kaggle",
    handle: "ximtiazx",
    url: "https://www.kaggle.com/ximtiazx",
    use: "For proof that I also lose sometimes",
  },
];

export const linkedin = channels[0].url;

/** The first thing anyone reads. 1,729 is also the number of dots in the cubes further down. */
export const headline = {
  times: 1729,
  text: (times: number) => `My AI works.\nI only broke it ${times.toLocaleString("en-US")} times.`,
  under:
    "Imtiaz here. By day I build multi-agent systems for engineers. By night I build things like this, and then I break those too.",
};

/** The last thing every page says, next to two hands holding the world. */
export const closing = {
  line: "It only holds together in human hands.",
  body: "AI finds the pattern. People decide what it means. The work I care about needs both.",
  invite: "Let’s build something worth holding.",
};
