// Career history. `years` drives the home page, everything else drives /resume.
// The resume is written straight: outcome first, then how, then the tools.

export interface Chapter {
  years: string;
  title: string;
  points: string[];
  tools: string;
}

export const summary =
  "Data and AI consultant with five years at Accenture and a master’s in statistics. I lead generative AI work from the first business case to a system people use: agents that operate inside engineering platforms, evaluation that shows whether they can be trusted, and governance that holds up in review. Equally comfortable in a steering meeting and in the code.";

/** The four numbers worth remembering. Also in the points below, with context. */
export const impact = [
  { value: "75%", label: "less manual effort on telecom network planning, from 600 person-days to 150" },
  { value: "1,500+", label: "planning errors prevented each year across fiber projects" },
  { value: "100+", label: "machine learning and generative AI systems assessed for risk" },
  { value: "25+", label: "internal studies published on how large language models behave" },
];

export const chapters: Chapter[] = [
  {
    years: "2026 to now",
    title: "Agentic AI for engineering change and issue management",
    points: [
      "Lead the design of a multi-agent system that lets automotive engineers run change management in plain language, from raising a change action and revising a part to routing it for approval.",
      "Architected the orchestration between language models and PLM APIs, so every state change follows the platform’s own rules and leaves an audit trail.",
      "Extending the same approach to Jira, where an agent creates, assigns, tracks and routes engineering issues. In development.",
      "The first proof of concept earned an extended engagement and opened new client conversations.",
    ],
    tools: "LLM orchestration, function calling, 3DEXPERIENCE, Teamcenter, Jira, Python",
  },
  {
    years: "2025 to 2026",
    title: "Agents for product data and bills of materials",
    points: [
      "Built agents that validate bills of materials, run quality checks and keep Siemens Teamcenter and SAP in agreement.",
      "Connected engineering to procurement, material and inventory data in SAP, so design decisions reach the supply chain sooner.",
      "Delivered a multi-user assistant grounded in engineering knowledge, which shortened manual validation cycles and grew into multi-client interest.",
    ],
    tools: "RAG, agents, Azure OpenAI, Azure AI Search, Teamcenter, SAP",
  },
  {
    years: "2024 to 2025",
    title: "Multimodal validation for telecom networks",
    points: [
      "Designed and deployed a system that checks written site surveys against photos of the same site, before errors reach the build.",
      "Cut manual engineering effort by 75%, from 600 to 150 person-days, and prevented more than 1,500 planning errors a year.",
    ],
    tools: "Multimodal LLMs, computer vision, validation pipelines, Python",
  },
  {
    years: "2023 to 2024",
    title: "LLM evaluation and applied research",
    points: [
      "Published more than 25 internal studies on LLM behavior, cost and reliability, used to shape solution design and delivery.",
      "Turned the methods into repeatable evaluations that other teams could run on their own systems.",
    ],
    tools: "LLM evaluation, experiment design, prompt engineering, LangChain, LangFlow",
  },
  {
    years: "2023",
    title: "Responsible AI and governance",
    points: [
      "Assessed more than 100 machine learning and generative AI systems and worked with their owners on validation and mitigation.",
      "Created governance frameworks aligned with emerging AI regulation, and supported client proposals on ethical AI.",
    ],
    tools: "AI risk assessment, governance frameworks, EU AI Act alignment",
  },
  {
    years: "2021 to 2022",
    title: "Machine learning for water infrastructure",
    points: [
      "Built models that flag likely lead contamination with about 85% accuracy, and detect faulty flow meters to reduce water loss.",
      "Estimated how long buried assets would last, using survival analysis.",
    ],
    tools: "Python, anomaly detection, survival analysis, predictive modeling",
  },
];

export const education = [
  { title: "M.Sc. in Statistics", place: "Presidency University, Kolkata", year: "2021" },
  { title: "B.Sc. (Honours) in Statistics", place: "University of Calcutta", year: "2019" },
];

export const skills: { group: string; items: string }[] = [
  {
    group: "Generative AI",
    items: "Multi-agent systems, orchestration, RAG, function calling, prompt engineering, LangGraph, LangChain, LangFlow",
  },
  { group: "Evaluation and trust", items: "LLM evaluation, experiment design, AI risk assessment, governance, EU AI Act alignment" },
  {
    group: "Machine learning",
    items: "Statistical modeling, deep learning, NLP, computer vision, survival analysis, ensemble methods",
  },
  { group: "Engineering platforms", items: "Siemens Teamcenter, Dassault Systèmes 3DEXPERIENCE, SAP, Jira" },
  { group: "Models and frameworks", items: "Azure OpenAI, OpenAI API, Claude API, Claude Code, Hugging Face, FastAPI, Streamlit" },
  { group: "Languages and tools", items: "Python, SQL, R, PostgreSQL, PostGIS, Azure AI Search, Docker, Git" },
];

/** Work outside the job title. */
export const beyond = [
  {
    title: "Mentor, decentralized science",
    body: "Guided students and independent researchers on AI, Web3 and open science projects.",
  },
  {
    title: "On-chain research, since 2018",
    body: "Protocol design, token economics and on-chain data across two market cycles, with early testing on more than 15 networks.",
  },
  {
    title: "Recognition at Accenture",
    body: "Awards for collaboration, delivery and leadership in generative AI work. An AI art piece was shown to more than 1,000 people at a company townhall.",
  },
];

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
