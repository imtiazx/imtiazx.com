// What the two hands hold, in order. The shapes themselves are in lib/acts.ts,
// and both lists have to stay the same length.

export interface ActCopy {
  name: string;
  line: string;
}

export const story: ActCopy[] = [
  { name: "Singularity", line: "Everything, before anyone filed a ticket." },
  { name: "Universe", line: "Shipped without a test plan." },
  { name: "Life", line: "Four letters. Endless bugs." },
  { name: "Mind", line: "Runs on 20 watts and coffee." },
  { name: "Network", line: "Loosely inspired by the last one." },
  { name: "Silicon", line: "Sand that learned to answer back." },
  { name: "Bitcoin", line: "Don’t trust. Verify. Repeat." },
  { name: "Market", line: "Everyone is a genius until Tuesday." },
  { name: "Security", line: "Somebody has to say no to the AI." },
];
