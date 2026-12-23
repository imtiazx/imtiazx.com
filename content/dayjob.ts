// What Imtiaz does at work. Kept separate from the hobby projects on purpose.

export interface Duty {
  system: string;
  maker: string;
  line: string;
  body: string;
}

export const duties: Duty[] = [
  {
    system: "Teamcenter",
    maker: "Siemens",
    line: "Bills of materials, minus the squinting",
    body: "Agents that validate BOMs, spot what doesn't add up and carry change requests through.",
  },
  {
    system: "3DEXPERIENCE",
    maker: "Dassault Systèmes",
    line: "Change management by conversation",
    body: "Say what needs to change. The agent raises the action, revises the part and finds the right approver.",
  },
  {
    system: "SAP",
    maker: "SAP",
    line: "Procurement, materials and stock",
    body: "Agents that connect engineering to buying, so the part on the drawing is also a part you can get.",
  },
  {
    system: "Jira",
    maker: "Atlassian",
    line: "Issues that chase themselves",
    body: "An agent that creates, assigns and follows up issues, so people can go back to fixing them. In development.",
  },
];
