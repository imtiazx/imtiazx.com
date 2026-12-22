// Certificates and competitions. The home page shows `receipts`. The resume
// shows everything.

export interface Standing {
  id: string;
  name: string;
  host: string;
  year: string;
  place: number;
  field: number;
  fieldLabel: string;
  note: string;
  url: string;
}

export const standings: Standing[] = [
  {
    id: "langflow",
    name: "AI Devs India, LangFlow Challenge",
    host: "LangFlow",
    year: "2024",
    place: 3,
    field: 12000,
    fieldLabel: "12,000+",
    note: "Prompt engineering techniques built as LangFlow workflows.",
    url: "https://www.crowdcast.io/c/challenge-2-ai-devs",
  },
  {
    id: "summer-analytics",
    name: "Summer Analytics Capstone",
    host: "Kaggle",
    year: "2020",
    place: 46,
    field: 854,
    fieldLabel: "854",
    note: "Predicting which employees were likely to leave.",
    url: "https://www.kaggle.com/competitions/summeranalytics2020",
  },
];

export interface Award {
  title: string;
  detail: string;
  year: string;
  link: { label: string; href: string };
}

export const awards: Award[] = [
  {
    title: "1st place, BRIDGEi2i computer vision challenge",
    detail: "Read arithmetic from images with transfer learning, then shipped it as an app.",
    year: "2021",
    link: {
      label: "See the code",
      href: "https://github.com/imtiazx/Extracting-Arithmetic-Expression-using-YOLO",
    },
  },
  {
    title: "Claude Certified Architect, Foundations",
    detail: "Anthropic",
    year: "2026",
    link: { label: "Verify", href: "https://verify.skilljar.com/c/nyxp4wsf66x4" },
  },
  {
    title: "Reinvention with Agentic AI",
    detail: "Stanford HAI, through Accenture",
    year: "2026",
    link: {
      label: "Verify",
      href: "https://www.credly.com/badges/374ff723-9edd-4185-969d-ceb8dc3d39c9",
    },
  },
];

export const receipts: { title: string; from: string; year: string; label: string; href: string }[] = [
  {
    title: "Claude Certified Architect, Foundations",
    from: "Anthropic",
    year: "2026",
    label: "Verify",
    href: "https://verify.skilljar.com/c/nyxp4wsf66x4",
  },
  {
    title: "Reinvention with Agentic AI",
    from: "Stanford HAI, through Accenture",
    year: "2026",
    label: "Verify",
    href: "https://www.credly.com/badges/374ff723-9edd-4185-969d-ceb8dc3d39c9",
  },
  {
    title: "3rd of 12,000+, LangFlow Challenge",
    from: "AI Devs India",
    year: "2024",
    label: "Event",
    href: "https://www.crowdcast.io/c/challenge-2-ai-devs",
  },
  {
    title: "1st place, computer vision challenge",
    from: "BRIDGEi2i",
    year: "2021",
    label: "Code",
    href: "https://github.com/imtiazx/Extracting-Arithmetic-Expression-using-YOLO",
  },
];
