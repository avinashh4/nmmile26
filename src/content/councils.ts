// Council slots. Rename, re-order, add or remove freely: the 3D assembly hall,
// the councils index and each council page are generated from this list.
// The hall lays out up to 12 councils comfortably.

export type Council = {
  slug: string;
  abbr: string; // shown on the banner and placard
  name?: string; // full name, if the abbreviation stands for something
  color: string; // banner colour in the hall and on the page
  logo?: string; // council logo in /public, e.g. "/councils/astra.webp" (square works best)
  level?: "Junior"; // junior councils get a tag on their card and page
  agendaKind?: "scenario"; // crisis-style councils with one scenario instead of numbered agendas
  agenda: string[]; // leave empty until topics are released
  chairs: { name: string; role: string }[];
  guideUrl?: string; // study guide PDF, e.g. "/guides/astra.pdf"
  allocations?: string; // allocations PDF in /public, e.g. "/allocations/astra.pdf"; leave out until released
  blurb?: string; // one line about the committee; leave out until confirmed
};

export const councils: Council[] = [
  {
    slug: "finex",
    abbr: "FINEX",
    // TODO: secretariat to pick one: "Financial Innovation & Exchange" or "Global Financial Network"
    name: "Financial Innovation & Exchange",
    color: "#2E5E5A",
    logo: "/councils/finex.webp",
    allocations: "/allocations/finex.pdf",
    guideUrl: "/guides/finex.pdf",
    agenda: [
      "How Does Development Financing and Sovereign Debt Keep Struggling Economies Dependent Over Time?",
      "The Rise of Digital Currencies and Their Effect on International Banking and Financial Stability",
    ],
    chairs: [],
  },
  {
    slug: "astra",
    abbr: "ASTRA",
    name: "Alliance for Space Technology, Resources, and Authority",
    color: "#2B3A7A",
    logo: "/councils/astra.webp",
    allocations: "/allocations/astra.pdf",
    guideUrl: "/guides/astra.pdf",
    agenda: [
      "Who Controls Space Resources and How Should Space Exploration Be Governed?",
      "Strengthening Planetary Defense and the World’s Response to Threats From Space",
    ],
    chairs: [],
  },
  {
    slug: "juris",
    abbr: "JURIS",
    name: "Judicial Union for Rights, Integrity, and Statutes",
    color: "#1B1A17",
    logo: "/councils/juris.webp",
    allocations: "/allocations/juris.pdf",
    guideUrl: "/guides/juris.pdf",
    agenda: [
      "The Worldwide Conflict Between Generative AI Companies and Media Production Houses Over Intellectual Property Protection",
      "How Do Interests in National Security and Economic Protectionism Contribute to Corporate Monopolization?",
    ],
    chairs: [],
  },
  {
    slug: "nexus",
    abbr: "NEXUS",
    name: "Network for Entertainment, Xtreme Media, and Universal Streaming",
    color: "#A2326B",
    logo: "/councils/nexus.webp",
    allocations: "/allocations/nexus.pdf",
    guideUrl: "/guides/nexus.pdf",
    agenda: [
      "Unfair Revenue Distribution Between Dependent Digital Platforms and Creators",
      "The Evolving Entertainment Industry and Reforming Restrictions on Streaming Platform Revenue",
    ],
    chairs: [],
  },
  {
    slug: "terra",
    abbr: "TERRA",
    name: "The Environmental Research and Resource Alliance",
    color: "#5C7F3A",
    logo: "/councils/terra.webp",
    allocations: "/allocations/terra.pdf",
    guideUrl: "/guides/terra.pdf",
    level: "Junior",
    agenda: [
      "Should Corporations Be Held Accountable for Their Environmental Neglect and Sustainability Claims?",
      "Who Should Be Responsible for the Costs of Building Sustainable Supply Chains?",
    ],
    chairs: [],
  },
  {
    slug: "veritas",
    abbr: "VERITAS",
    name: "The Truth",
    color: "#C8573A",
    logo: "/councils/veritas.webp",
    allocations: "/allocations/veritas.pdf",
    guideUrl: "/guides/veritas.pdf",
    agendaKind: "scenario",
    agenda: [
      "Global-Zero: Control of Satellite Electricity and Communication by the ZIPHERS",
    ],
    chairs: [],
  },
  {
    slug: "nova",
    abbr: "NOVA",
    name: "Network for Opportunities, Vision, and Artificial Intelligence",
    color: "#6B4FA0",
    logo: "/councils/nova.webp",
    allocations: "/allocations/nova.pdf",
    guideUrl: "/guides/nova.pdf",
    level: "Junior",
    agenda: [
      "The Increasing Role of AI on the General Workforce and Its Implications",
      "How Does the Use of AI Affect Student Learning and Independent Thought?",
    ],
    chairs: [],
  },
  {
    slug: "shield",
    abbr: "SHIELD",
    name: "Summit for Human Integrity, Ethics, and Digital Life",
    color: "#3F6FB0",
    logo: "/councils/shield.webp",
    allocations: "/allocations/shield.pdf",
    guideUrl: "/guides/shield.pdf",
    agenda: [
      "Platform Accountability in Preserving Minor Protection and Digital Freedom",
      "The Balance Between National Security Through Government Surveillance and Individual Digital Privacy",
    ],
    chairs: [],
  },
  {
    slug: "spiderverse",
    abbr: "SPIDERVERSE",
    color: "#B3261E",
    logo: "/councils/spiderverse.webp",
    allocations: "/allocations/spiderverse.pdf",
    guideUrl: "/guides/spiderverse.pdf",
    agendaKind: "scenario",
    agenda: [
      "Save One, Risk Them All: Weighing the Limits of Intervention Against the Merging Universes the Spider Society Must Now Contain",
    ],
    chairs: [],
  },
  {
    slug: "odyssey",
    abbr: "ODYSSEY",
    color: "#B08D4A",
    logo: "/councils/odyssey.webp",
    allocations: "/allocations/odyssey.pdf",
    guideUrl: "/guides/odyssey.pdf",
    agendaKind: "scenario",
    agenda: [
      "The Legacy of the Trojan War: Was the War on Troy Worth What Ithaca Lost, and Can a Kingdom Stay Loyal to a King That Never Came Back?",
    ],
    chairs: [],
  },
  {
    slug: "fifa",
    abbr: "FIFA",
    color: "#1F7A8C",
    logo: "/councils/fifa.webp",
    allocations: "/allocations/fifa.pdf",
    guideUrl: "/guides/fifa.pdf",
    agenda: [
      "A Competitive Auction Reflecting the Financial and Sporting Side of the World Football Transfer Market",
      "How Do Financial Sustainability Regulations Affect Competition and Investment in World Football?",
    ],
    chairs: [],
  },
];

export const getCouncil = (slug: string) => councils.find((c) => c.slug === slug);

/** Full name when there is one, otherwise the abbreviation. */
export const councilTitle = (c: Council) => c.name ?? c.abbr;
