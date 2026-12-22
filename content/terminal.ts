// What the terminal says back. Shapes, links and tricks are wired up in
// components/Terminal.tsx.

export const chips = ["brain", "galaxy", "mess", "help"] as const;

/** Typed out one after another while the terminal waits. */
export const ideas = ["say your name", "brain", "mess", "hire imtiaz", "why"];

export const replies: Record<string, string> = {
  help: "say <anything>, brain, agents, galaxy, 1729, mess, stats, why, play, hire. And a few I won't mention.",
  whoami: "You, hopefully a nice person. Me, Imtiaz. Data and AI consultant, statistician, collector of failure cases.",
  why: "I picked >_ as my logo in 2018, because I thought the terminal was the most powerful thing on a computer. Then AI moved into the terminal. I have been smug ever since.",
  brain: "A real human brain, averaged from MRI scans of 40 people. Drag it. They won't mind.",
  agents: "One in the middle, thirteen around it, and nobody asking for a status update.",
  galaxy: "Everything, slightly further away.",
  "1729": "9 cubed plus 10 cubed. Also 1 cubed plus 12 cubed. No smaller number is two cubes in two ways.",
  bell: "The most famous curve in the world. The orange bits are where the stories are.",
  terminal: "You are looking at it.",
  mess: "Done. Watch it get back to work.",
  still: "Your device asks for less motion, so please imagine a terrible mess.",
  "rm -rf /": "Bold. Everything is on its way out.",
  hire: "Excellent command. Opening the paperwork: LinkedIn is the fastest way to reach me.",
  ls: "builds  lab  resume  secrets.txt",
  "cat secrets.txt": "The puzzle further down has exactly one answer. Everybody blames Gus.",
  sudo: "You already had permission. That was the test.",
  vim: "I like you, so I won't.",
  exit: "There is no exit. There is a scroll wheel.",
  coffee: "418. I am a portfolio.",
  gus: "Leave Gus alone.",
};
export const unknown = "Never heard of it. Try help, or say followed by anything.";
