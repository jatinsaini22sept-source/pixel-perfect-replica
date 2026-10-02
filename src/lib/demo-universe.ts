/**
 * Sample universe used on the landing page and the /demo explorer.
 * Purely local data — nothing is fetched, nothing is stored.
 */

export type DemoNode = {
  id: string;
  label: string;
  cluster: string;
  size: number;
  blurb?: string | undefined;
};

export type DemoLink = { source: string; target: string; strength?: number };

const CLUSTERS: Array<{
  name: string;
  hub: string;
  blurb: string;
  members: string[];
}> = [
  {
    name: "intelligence",
    hub: "Artificial Intelligence",
    blurb: "Machines that learn patterns from the world, and what that changes.",
    members: [
      "Machine Learning",
      "Neural Networks",
      "Language Models",
      "Data",
      "Prediction",
      "Agents",
      "Alignment",
      "Compute",
      "Training",
      "Reasoning",
    ],
  },
  {
    name: "making",
    hub: "Programming",
    blurb: "Turning an idea into something that actually runs.",
    members: [
      "Abstraction",
      "Debugging",
      "C++",
      "Systems Design",
      "Open Source",
      "Compilers",
      "Craft",
      "Refactoring",
      "Interfaces",
      "Performance",
    ],
  },
  {
    name: "ventures",
    hub: "Startups",
    blurb: "Small groups betting that something should exist.",
    members: [
      "Founders",
      "Small Business",
      "Distribution",
      "Pricing",
      "First Customers",
      "Risk",
      "Momentum",
      "Positioning",
      "Runway",
    ],
  },
  {
    name: "automation",
    hub: "Automation",
    blurb: "Removing the work nobody wanted to do twice.",
    members: [
      "Workflows",
      "Repetition",
      "Leverage",
      "Future of Work",
      "Scripts",
      "Operations",
      "Efficiency",
    ],
  },
  {
    name: "mind",
    hub: "Attention",
    blurb: "The scarce resource everything else competes for.",
    members: [
      "Focus",
      "Distraction",
      "Deep Work",
      "Algorithms",
      "Social Media",
      "Boredom",
      "Stillness",
      "Notifications",
      "Willpower",
    ],
  },
  {
    name: "learning",
    hub: "Learning",
    blurb: "Understanding that survives being tested.",
    members: [
      "Practice",
      "Repetition Curve",
      "Teaching",
      "Feynman",
      "Notes",
      "Mistakes",
      "Curiosity",
      "First Principles",
      "Mastery",
    ],
  },
  {
    name: "thought",
    hub: "Philosophy",
    blurb: "Questions that don't resolve, but sharpen everything else.",
    members: [
      "Meaning",
      "Ethics",
      "Consciousness",
      "Stoicism",
      "Free Will",
      "Language",
      "Truth",
      "Identity",
    ],
  },
  {
    name: "psyche",
    hub: "Psychology",
    blurb: "Why people do the thing instead of the better thing.",
    members: [
      "Habits",
      "Motivation",
      "Bias",
      "Memory",
      "Emotion",
      "Flow",
      "Self Image",
      "Anxiety",
    ],
  },
  {
    name: "creation",
    hub: "Creativity",
    blurb: "Combinations nobody asked for, until they did.",
    members: [
      "Taste",
      "Constraint",
      "Improvisation",
      "Music",
      "Writing",
      "Design",
      "Play",
      "Originality",
    ],
  },
  {
    name: "library",
    hub: "Books",
    blurb: "Borrowed thinking, compounded over years.",
    members: ["Essays", "Margin Notes", "Rereading", "Authors", "Highlights", "Fiction"],
  },
  {
    name: "seeds",
    hub: "Ideas",
    blurb: "Fragments waiting for a second fragment.",
    members: [
      "Notebooks",
      "Serendipity",
      "Half Thoughts",
      "Connections",
      "Questions",
      "Analogy",
      "Insight",
    ],
  },
  {
    name: "ahead",
    hub: "Future",
    blurb: "The part of the map you're still drawing.",
    members: ["Technology", "Cities", "Energy", "Longevity", "Space", "Climate", "Education"],
  },
];

const HUB_LINKS: Array<[string, string]> = [
  ["Artificial Intelligence", "Programming"],
  ["Artificial Intelligence", "Automation"],
  ["Artificial Intelligence", "Future"],
  ["Programming", "Startups"],
  ["Programming", "Learning"],
  ["Startups", "Automation"],
  ["Startups", "Future"],
  ["Automation", "Attention"],
  ["Attention", "Psychology"],
  ["Attention", "Learning"],
  ["Learning", "Books"],
  ["Learning", "Ideas"],
  ["Philosophy", "Psychology"],
  ["Philosophy", "Ideas"],
  ["Creativity", "Ideas"],
  ["Creativity", "Books"],
  ["Psychology", "Creativity"],
  ["Books", "Ideas"],
  ["Ideas", "Future"],
  ["Philosophy", "Attention"],
  ["Automation", "Programming"],
  ["Future", "Psychology"],
];

const CROSS_LINKS: Array<[string, string]> = [
  ["Machine Learning", "Data"],
  ["Language Models", "Writing"],
  ["Algorithms", "Social Media"],
  ["Deep Work", "Flow"],
  ["Habits", "Practice"],
  ["Small Business", "Workflows"],
  ["Leverage", "Pricing"],
  ["Curiosity", "Questions"],
  ["First Principles", "Abstraction"],
  ["Notes", "Margin Notes"],
  ["Connections", "Serendipity"],
  ["Risk", "Anxiety"],
  ["Future of Work", "Operations"],
  ["Taste", "Design"],
  ["Memory", "Rereading"],
  ["Compute", "Energy"],
  ["Education", "Teaching"],
  ["Meaning", "Motivation"],
  ["Distraction", "Notifications"],
  ["Craft", "Mastery"],
  ["Analogy", "Insight"],
  ["Identity", "Self Image"],
  ["Cities", "Climate"],
  ["Interfaces", "Design"],
  ["Prediction", "Bias"],
  ["Open Source", "Community"],
];

export type DemoGraph = { nodes: DemoNode[]; links: DemoLink[] };

let cached: DemoGraph | null = null;

export function demoUniverse(): DemoGraph {
  if (cached) return cached;

  const nodes: DemoNode[] = [];
  const links: DemoLink[] = [];
  const index = new Map<string, DemoNode>();

  const add = (label: string, cluster: string, size: number, blurb?: string) => {
    const existing = index.get(label);
    if (existing) return existing;
    const node: DemoNode = { id: label, label, cluster, size, blurb };
    index.set(label, node);
    nodes.push(node);
    return node;
  };

  for (const cluster of CLUSTERS) {
    add(cluster.hub, cluster.name, 9, cluster.blurb);
    cluster.members.forEach((member, i) => {
      add(member, cluster.name, i % 3 === 0 ? 5.5 : 4);
      links.push({ source: cluster.hub, target: member, strength: 0.9 });
      if (i > 0 && i % 2 === 0) {
        links.push({ source: cluster.members[i - 1]!, target: member, strength: 0.4 });
      }
    });
  }

  add("Community", "ventures", 4);

  for (const [a, b] of HUB_LINKS) {
    if (index.has(a) && index.has(b)) links.push({ source: a, target: b, strength: 0.7 });
  }
  for (const [a, b] of CROSS_LINKS) {
    if (index.has(a) && index.has(b)) links.push({ source: a, target: b, strength: 0.35 });
  }

  cached = { nodes, links };
  return cached;
}

export const DEMO_HUBS = CLUSTERS.map((c) => c.hub);
