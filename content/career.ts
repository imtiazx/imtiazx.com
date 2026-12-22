// Career history. `years` drives the home page, `chapters` drives /resume.

export interface Chapter {
  years: string;
  title: string;
  body: string;
  points: string[];
}

export const chapters: Chapter[] = [
  {
    years: "Now",
    title: "Agents for engineering teams",
    body: "Engineers ask in plain language, and the agent does the paperwork inside 3DEXPERIENCE and JIRA.",
    points: [
      "Building an agentic system for automotive issue management in JIRA: creating, assigning, tracking and routing issues by conversation.",
      "Built agents for change management in Siemens Teamcenter.",
      "Developed an agentic solution on the Dassault Systèmes 3DEXPERIENCE platform for engineering change management, from change actions and part revisions to approvals.",
      "Designed the orchestration between LLMs and PLM APIs so each state change follows the rules and leaves an audit log.",
    ],
  },
  {
    years: "2025 to 2026",
    title: "AI across product data",
    body: "Agents and retrieval over bills of materials, keeping Siemens Teamcenter and SAP in step.",
    points: [
      "Built agents and domain-specific retrieval for BOM validation, quality checks and data sync across Siemens Teamcenter and SAP.",
      "Integrated agents with SAP ERP for procurement, material and inventory management.",
      "Built a multi-user conversational platform grounded in engineering knowledge, reducing manual validation.",
    ],
  },
  {
    years: "2024 to 2025",
    title: "Checking words against pictures",
    body: "A telecom survey system that compares what was written with what the site photos show.",
    points: [
      "Designed and deployed a GenAI validation system that checks survey text against on-site images for a telecom client.",
      "Cut manual engineering effort by 75%, from 600 to 150 person-days.",
      "Prevented 1,500+ planning errors a year across fiber network projects.",
    ],
  },
  {
    years: "2023 to 2024",
    title: "Learning how LLMs fail",
    body: "More than 25 internal studies, turned into repeatable ways to test LLM systems.",
    points: [
      "Published 25+ internal experimental studies and developed repeatable evaluation methods for LLM systems.",
    ],
  },
  {
    years: "2023",
    title: "Responsible AI",
    body: "Risk assessments for more than 100 machine learning and GenAI systems.",
    points: [
      "Assessed 100+ ML and GenAI systems for risk and worked with teams on validation and mitigation.",
    ],
  },
  {
    years: "2021 to 2022",
    title: "Machine learning for water networks",
    body: "First role at Accenture: applied models for water infrastructure.",
    points: ["Built applied machine learning models for water infrastructure."],
  },
];

export const education = [
  { title: "M.Sc. in Statistics", place: "Presidency University, Kolkata", year: "2021" },
  { title: "B.Sc. (Honours) in Statistics", place: "University of Calcutta", year: "2019" },
];

export const skills: { group: string; items: string }[] = [
  {
    group: "Generative AI",
    items: "Agents, orchestration, RAG, function calling, prompt design, LLM evaluation",
  },
  {
    group: "Statistics and ML",
    items: "Statistical modeling, experiment design, deep learning, NLP, computer vision",
  },
  {
    group: "Responsible AI",
    items: "Risk assessment, governance, validation, mitigation",
  },
  {
    group: "Tools",
    items: "Python, SQL, R, Azure OpenAI, OpenAI API, Claude, LangChain, LangFlow, FastAPI, Hugging Face, Streamlit",
  },
];

export const summary =
  "Data and AI consultant with about five years at Accenture, in the Supply Chain and Engineering practice. I take AI from strategy to working systems: agents inside engineering platforms, evaluation methods for LLMs, and governance that teams can follow. Trained as a statistician, and still hands on with the code.";

export interface Year {
  year: number;
  title: string;
  body: string;
  /** Marks the year that has not happened yet. */
  loading?: boolean;
}

export const years: Year[] = [
  {
    year: 2021,
    title: "Graduated. Panicked. Got hired.",
    body: "Finished an M.Sc. in Statistics and joined Accenture. My first models worked on water analytics.",
  },
  {
    year: 2022,
    title: "Made AI art before it was cool",
    body: "Water analytics by day. By night, StyleGAN and early diffusion. One reel ended up in front of 1,000+ people at a townhall.",
  },
  {
    year: 2023,
    title: "Started asking AI hard questions",
    body: "Moved into responsible AI and governance. Reviewed 100+ AI and machine learning applications for risk.",
  },
  {
    year: 2024,
    title: "Broke LLMs, took notes",
    body: "Published 25+ experiments internally on how generative AI behaves, and how to test it so the results repeat.",
  },
  {
    year: 2025,
    title: "Taught agents to read a bill of materials",
    body: "Agents for engineering: Teamcenter on one side, SAP on the other, and BOM validation in between.",
  },
  {
    year: 2026,
    title: "Gave them real responsibilities",
    body: "Change management in 3DEXPERIENCE and Teamcenter, and an issue assistant for Jira. Mostly for automotive.",
  },
  {
    year: 2027,
    title: "Next up",
    body: "Main quest: evaluating agentic AI systems. Side quest: rapid prototyping, from idea to something you can click.",
    loading: true,
  },
];
