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
  title: "imtiazx, who builds AI and then tries to break it",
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

/** The last thing every page says, next to two hands holding the world. */
export const closing = {
  line: "It only holds together in human hands.",
  body: "AI finds the pattern. People decide what it means. The work I care about needs both.",
  invite: "Let’s build something worth holding.",
};
