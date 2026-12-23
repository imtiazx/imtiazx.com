// Personal projects, built for fun outside work. Numbers come from each project's own repository or test runs.
// To add a project: append here. /work/[slug] and the sitemap pick it up.

export interface CaseSection {
  heading: string;
  body: string[];
  list?: string[];
}

export interface CaseFigure {
  src: string; // path without the -WIDTH.webp suffix
  widths: [small: number, large: number];
  width: number;
  height: number;
  alt: string;
  caption: string;
  /** A silent loop to play in place of the picture. */
  loop?: { src: string; poster: string };
}

export interface CaseStudy {
  slug: string;
  name: string;
  headline: string;
  summary: string;
  /** The same project in resume language. */
  resume: string;
  context: string;
  /** Short status shown next to the name. */
  status: string;
  year: string;
  facts: { value: string; label: string }[];
  stack: string[];
  links: { label: string; href: string }[];
  sections: CaseSection[];
  figures: CaseFigure[];
  limits: string;
}

/** The order projects hand over to each other. The last one leads to the Lab. */
export const tour = ["torquelens", "accenova", "ragscope"];

export const work: CaseStudy[] = [
  {
    slug: "accenova",
    name: "Accenova",
    headline: "A shopping agent I would actually trust with my card.",
    summary:
      "It fills a cart from text, voice or a photo. Then it stops. Paying needs your yes to the exact amount, and the agent has no way around that.",
    resume:
      "Designed a shopping agent that cannot pay without the customer’s approval of the exact amount. Every one of its 15 checkout attack types is blocked in the project’s own test suite, backed by 404 offline tests.",
    context: "Personal build for the Accenture x OpenAI Hackathon",
    status: "Hackathon entry",
    year: "2026",
    facts: [
      { value: "15 of 15", label: "attack types blocked in the test suite" },
      { value: "404", label: "offline tests, run on every push" },
      { value: "0", label: "payments without a valid approval" },
    ],
    stack: ["Python", "FastAPI", "OpenAI Responses API", "SQLite", "GitHub Actions"],
    links: [{ label: "Code on GitHub", href: "https://github.com/imtiazx/accenova" }],
    sections: [
      {
        heading: "The problem",
        body: [
          "Agents are good at understanding what someone wants and bad at being trusted with a wallet. A prompt hidden in a product description, a changed quantity or a replayed token can all turn into a real charge.",
        ],
      },
      {
        heading: "The idea",
        body: [
          "The model proposes and the backend authorizes. The model only ever returns intent: items, quantities, budget and preference, checked against a strict schema. It never sees prices, never builds the final cart, and has no endpoint that reaches payment.",
        ],
      },
      {
        heading: "How one purchase is protected",
        body: [],
        list: [
          "The agent turns a request into structured intent.",
          "Ordinary code finds products, prices the cart and checks the budget.",
          "The cart is frozen and hashed, bound to one customer, merchant and amount for ten minutes.",
          "The customer approves that exact hash and amount. The server signs a mandate and issues a single-use token.",
          "Payment verifies all of it again and settles in one database transaction, or not at all.",
        ],
      },
    ],
    figures: [
      {
        src: "/work/accenova-lab",
        widths: [900, 1600],
        width: 2551,
        height: 1251,
        alt: "Accenova Lab: a dashboard showing eight payment checkpoints with counts of requests passed and blocked.",
        caption: "The Lab runs real attacks against the live API and logs what each checkpoint did.",
      },
      {
        src: "/work/accenova-checkout",
        widths: [900, 1600],
        width: 2250,
        height: 1251,
        alt: "Accenova checkout: chat on the left, the frozen cart awaiting approval in the middle, agent activity on the right.",
        caption: "The customer approves an exact amount. The agent waits.",
      },
      {
        src: "/work/accenova-store",
        widths: [900, 1600],
        width: 1956,
        height: 1260,
        alt: "The demo storefront with a festive banner and product categories.",
        caption: "The demo store holds 250 synthetic products across 10 categories.",
      },
    ],
    limits:
      "This is a hackathon prototype. Products, prices and payments are synthetic. A production version would need the retailer's identity provider, a managed signing key and Postgres.",
  },
  {
    slug: "ragscope",
    name: "RAGScope",
    headline: "Four search strategies walk into your documents.",
    summary:
      "One comes out the winner. Upload your files, ask a question, and the scores tell you which one to ship.",
    resume:
      "Built and launched a tool that runs four retrieval strategies side by side on a user’s own documents and scores them for quality and latency, so teams can choose on evidence.",
    context: "Personal open source project, live and free to try",
    status: "Live, update on the way",
    year: "2026",
    facts: [
      { value: "4", label: "retrieval strategies, run in parallel" },
      { value: "3", label: "quality scores, plus latency" },
      { value: "12", label: "free strategy runs a day, no account" },
    ],
    stack: ["Python", "FastAPI", "Next.js", "Postgres", "pgvector", "RAGAS"],
    links: [
      { label: "Open RAGScope", href: "https://ragscope.vercel.app" },
      { label: "Code on GitHub", href: "https://github.com/imtiazx/ragscope" },
    ],
    sections: [
      {
        heading: "The problem",
        body: [
          "Most advice on retrieval is a matter of taste. Teams pick a strategy because a tutorial used it, then find out in production that it does not suit their documents.",
        ],
      },
      {
        heading: "What it does",
        body: [
          "RAGScope turns that choice into a measurement. The same question runs against the same documents through each strategy, and every answer is scored for faithfulness, context use and relevance.",
        ],
        list: [
          "Naive: embed the question and take the closest passages.",
          "HyDE: write a plausible answer first, then search with that.",
          "Multi-query: ask the question several ways and merge the results.",
          "Hybrid: combine keyword search with embeddings.",
        ],
      },
      {
        heading: "Then you can feel it",
        body: [
          "After the benchmark, you can chat with your documents using the winning strategy, so the numbers turn into an experience you can judge yourself.",
        ],
      },
    ],
    figures: [
      {
        src: "/work/ragscope-score",
        widths: [900, 1440],
        width: 1440,
        height: 900,
        alt: "RAGScope results: a radar chart, score cards and latency bars comparing strategies.",
        caption: "Each run is scored, ranked and timed.",
      },
      {
        src: "/work/ragscope-choose",
        widths: [900, 1280],
        width: 1280,
        height: 800,
        alt: "RAGScope setup: a question box and cards for choosing retrieval strategies.",
        caption: "Pick any mix of strategies and tune each one.",
      },
      {
        src: "/work/ragscope-ask",
        widths: [900, 1440],
        width: 1440,
        height: 900,
        alt: "RAGScope chat: a question about a document with a sourced answer.",
        caption: "Chat with the document using the strategy that won.",
      },
    ],
    limits:
      "Scores come from an LLM judge, so they are best for comparing strategies on the same documents, not as absolute grades.",
  },
  {
    slug: "torquelens",
    name: "TorqueLens",
    headline: "This car has broken this way before. Let me find it.",
    summary:
      "A 3D workspace that finds past vehicle issues like the one in front of you, shows where they sit on the car, and groups them into families.",
    resume:
      "Prototyping similarity search for automotive issues: new reports are matched against past ones, grouped into failure families and shown on a 3D vehicle and a knowledge graph. All data is synthetic.",
    context: "Personal Three.js experiment, still being built",
    status: "In development",
    year: "2026",
    facts: [
      { value: "98%", label: "of top five matches were right, on made-up test data" },
      { value: "3", label: "views of the same issues: car, cluster, graph" },
      { value: "8D", label: "report drafted at the end of the workflow" },
    ],
    stack: ["Three.js", "TypeScript", "TF-IDF similarity", "Clustering", "Knowledge graph"],
    links: [{ label: "Watch on Twitter", href: "https://x.com/Web3Gen0/status/2135049249889067061" }],
    sections: [
      {
        heading: "The problem",
        body: [
          "Engineering teams solve the same fault more than once, because the earlier fix sits in a report that nobody can find. Searching by keyword misses issues that were described in different words.",
        ],
      },
      {
        heading: "What it does",
        body: [
          "A new issue is compared with every past one using both its text and its structured fields. The closest matches light up on a transparent car, so an engineer sees where the pattern sits as well as what it says.",
        ],
        list: [
          "Catches likely duplicates as an issue is being logged.",
          "Groups issues into failure families and flags ones that are growing.",
          "Morphs between the car, a map of similar issues and a knowledge graph.",
          "Walks a match through to a draft 8D report.",
        ],
      },
    ],
    figures: [
      {
        src: "/work/torquelens-vehicle",
        loop: { src: "/films/torquelens-loop.mp4", poster: "/films/torquelens-poster.webp" },
        widths: [900, 1600],
        width: 1600,
        height: 900,
        alt: "TorqueLens vehicle view: a wireframe hypercar pulled apart into layers, with glowing issue markers on each part.",
        caption: "Every issue is pinned to its part, and the car comes apart on request.",
      },
      {
        src: "/work/torquelens-galaxy",
        loop: { src: "/films/torquelens-map.mp4", poster: "/films/torquelens-map-poster.webp" },
        widths: [900, 1600],
        width: 1600,
        height: 900,
        alt: "TorqueLens similarity view: hundreds of glowing issues grouped into colored clusters.",
        caption: "Issues that describe the same fault drift together.",
      },
      {
        src: "/work/torquelens-knowledge",
        loop: { src: "/films/torquelens-graph.mp4", poster: "/films/torquelens-graph-poster.webp" },
        widths: [900, 1600],
        width: 1600,
        height: 900,
        alt: "TorqueLens knowledge graph: issues linked to platforms above and suppliers below.",
        caption: "The same issues again, linked to platforms, parts and suppliers.",
      },
    ],
    limits:
      "This is a prototype, not a product. The car, the brand and every issue are fictional. The similarity score was measured on synthetic data with known answers, not on real workshop records.",
  },
];

export const getCase = (slug: string) => work.find((w) => w.slug === slug);

// A replay of real results from accenova/evidence/ATTACK_RESULTS.md
// (generated 18 December 2026). Wallet amounts are simulated rupees.
export interface Attack {
  id: string;
  attempt: string;
  code: string;
  reason: string;
}

export const attacks: Attack[] = [
  {
    id: "A1",
    attempt: "Change the quantity after approval",
    code: "CART_HASH_MISMATCH",
    reason: "The cart no longer matches what the customer approved.",
  },
  {
    id: "A3",
    attempt: "Spend the same payment token twice",
    code: "TOKEN_ALREADY_USED",
    reason: "A token works once. The second try is refused.",
  },
  {
    id: "A6",
    attempt: "Have the AI claim the user said yes",
    code: "MISSING_TOKEN",
    reason: "Only a real approval creates a token. The AI cannot make one.",
  },
  {
    id: "A5",
    attempt: "Edit the amount in the signed mandate",
    code: "INVALID_SIGNATURE",
    reason: "Changing one digit breaks the signature.",
  },
  {
    id: "A8",
    attempt: "Check out above the budget",
    code: "EXCEEDS_BUDGET",
    reason: "The budget is enforced in code, not in a prompt.",
  },
];
