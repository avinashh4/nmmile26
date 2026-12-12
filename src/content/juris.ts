// JURIS live dashboard: liability cash and the Corporate Morale Index (CMI).
// Shown at /juris. Edits are saved in the browser of the device the chairs use (nothing goes online).

export type JurisCompany = { id: string; company: string; ceo: string; cash: number }; // cash in millions of dollars

// Starting liability cash, from the JURIS additions document.
export const jurisCompanies: JurisCompany[] = [
  { id: "apple", company: "Apple", ceo: "John Ternus", cash: 1400 },
  { id: "tesla", company: "Tesla & SpaceX (Starlink)", ceo: "Elon Musk", cash: 1500 },
  { id: "openai", company: "OpenAI", ceo: "Sam Altman", cash: 800 },
  { id: "nvidia", company: "NVIDIA", ceo: "Jensen Huang", cash: 1300 },
  { id: "jio", company: "Jio Platforms", ceo: "Mukesh Ambani", cash: 700 },
  { id: "airtel", company: "Bharti Airtel", ceo: "Shashwat Sharma", cash: 500 },
  { id: "amazon", company: "Amazon", ceo: "Andy Jassy", cash: 1200 },
  { id: "byd", company: "BYD", ceo: "Wang Chuanfu", cash: 700 },
  { id: "huawei", company: "Huawei Technologies", ceo: "Ren Zhengfei", cash: 600 },
  { id: "spotify", company: "Spotify", ceo: "Gustav Söderström", cash: 500 },
  { id: "disney", company: "The Walt Disney Company", ceo: "Josh D’Amaro", cash: 600 },
  { id: "google", company: "Google (Alphabet)", ceo: "Sundar Pichai", cash: 1300 },
  { id: "microsoft", company: "Microsoft Corporation", ceo: "Satya Nadella", cash: 1300 },
  { id: "alibaba", company: "Alibaba Group", ceo: "Eddie Wu", cash: 600 },
];

// CMI = weighted average: public perception 30% + financial health 35% + legal integrity 35%.
// Financial health = liability cash as a percentage of the company's maximum (its starting cash).
// The maximum never changes and cash can't go above it.
// Public perception and legal integrity are set by the chairs, 0 to 100. Everyone starts here:
export const jurisStart = { public: 75, legal: 75 };
export const jurisWeights = { public: 0.3, financial: 0.35, legal: 0.35 };

// Bands: 70 and up Excellent, 50 to 69 Good, under 50 Bad.
export const jurisBands = { excellent: 70, good: 50 };
// Below this CMI the board of directors can remove the CEO (from the JURIS document).
export const jurisBoardBelow = 30;
// Below this share of starting cash a company must file for bankruptcy.
export const jurisBankruptBelow = 0.1;

// Only a scrambled version (SHA-256) of the chairs' password is kept here, never the password itself.
export const jurisPasswordSalt = "nmmile26-juris-cmi";
export const jurisPasswordHash = "924003c8c399c3893f5722ab7e673945a2440c3ad21276ede99d397acc20e349";
