// The opening act. Each step pairs one shape (lib/formations.ts) with one
// thing Imtiaz does. `shape` is a position in `sequence`.

export interface RoleStep {
  id: string;
  shape: number;
  role: string;
  line: string;
  body: string;
  caption: string;
}

export const roles: RoleStep[] = [
  {
    id: "data-scientist",
    shape: 1,
    role: "Data",
    line: "It started with a bell curve.",
    body: "I did a master's in statistics. I still can't hear the word average without asking what everyone else was doing.",
    caption: "Most dots behave. The orange ones are why I have a job.",
  },
  {
    id: "evaluation",
    shape: 2,
    role: "Evals",
    line: "Confident is not the same as correct.",
    body: "AI is excellent at sounding right. I have published 25+ internal experiments about catching it when it isn't.",
    caption: "Orange dots are wrong answers that talked their way past the line.",
  },
  {
    id: "forward-deployed",
    shape: 3,
    role: "Agents",
    line: "Then I let it near real engineers.",
    body: "The polite name is forward deployed engineering. I build agents that live inside the software engineers already use. Nobody has to learn a new tool. The agent does.",
    caption: "Each orange dot is a small errand somebody no longer runs.",
  },
  {
    id: "governance",
    shape: 4,
    role: "Trust",
    line: "I have cross-examined 100+ AI systems.",
    body: "This is called responsible AI. What can go wrong, who gets hurt, and how do we fix it before launch? It's the work I'm proudest of.",
    caption: "A real human brain, mapped from MRI scans. Orange marks the parts I'd like a word with.",
  },
  {
    id: "consultant",
    shape: 5,
    role: "Strategy",
    line: "Same parts. Better arrangement.",
    body: "That is most of consulting, honestly. These 1,729 dots make a 9 cube and a 10 cube. Watch them make a 1 and a 12.",
    caption: "1729 is the smallest number that can do this. Ramanujan noticed it about a taxi.",
  },
];

/** The last step of the opening: everything zooms out into one galaxy. */
export const zoomOut = {
  line: "Zoom out, and it's all one job.",
  body: "Make AI useful. Then make it behave.",
};
