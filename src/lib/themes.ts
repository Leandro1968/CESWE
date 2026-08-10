export type ThemeId =
  | "executive-gold"
  | "emerald-governance"
  | "midnight-navy"
  | "sunset-burgundy"
  | "modern-minimal-glass";

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  /** Full-page background gradient. */
  backgroundGradient: string;
  /** Gradient used on primary buttons, badges and chart accents. */
  accentGradient: string;
  swatch: [string, string];
  /** CSS custom properties applied to the document root. */
  vars: Record<string, string>;
  /** Ordered palette used by Recharts series. */
  chartColors: string[];
}

export const THEMES: ThemeDefinition[] = [
  {
    id: "executive-gold",
    name: "Executive Gold & Slate",
    tagline: "Deep Charcoal to Warm Amber",
    backgroundGradient: "linear-gradient(135deg, #14161a 0%, #23262d 45%, #4a3413 100%)",
    accentGradient: "linear-gradient(135deg, #f5b544 0%, #d98324 100%)",
    swatch: ["#23262d", "#f5b544"],
    vars: {
      "--surface": "26 28 33",
      "--surface-elevated": "34 37 44",
      "--border": "63 67 78",
      "--foreground": "244 244 245",
      "--muted-foreground": "163 166 175",
      "--accent": "245 181 68",
      "--accent-foreground": "28 22 6",
      "--ring": "245 181 68",
    },
    chartColors: ["#f5b544", "#d98324", "#e7cba9", "#8b9099", "#5c6169", "#c78a3b", "#f2e2c4"],
  },
  {
    id: "emerald-governance",
    name: "Emerald Governance",
    tagline: "Rich Forest Green to Emerald Mint",
    backgroundGradient: "linear-gradient(135deg, #06231a 0%, #0b3a2b 45%, #12634a 100%)",
    accentGradient: "linear-gradient(135deg, #3ddc97 0%, #14a06f 100%)",
    swatch: ["#0b3a2b", "#3ddc97"],
    vars: {
      "--surface": "8 38 29",
      "--surface-elevated": "12 51 39",
      "--border": "26 84 65",
      "--foreground": "236 253 245",
      "--muted-foreground": "148 195 178",
      "--accent": "61 220 151",
      "--accent-foreground": "3 33 24",
      "--ring": "61 220 151",
    },
    chartColors: ["#3ddc97", "#14a06f", "#8ee7c0", "#0f766e", "#5eead4", "#166534", "#a7f3d0"],
  },
  {
    id: "midnight-navy",
    name: "Midnight Navy",
    tagline: "Deep Ocean Blue to Electric Indigo",
    backgroundGradient: "linear-gradient(135deg, #060f2b 0%, #0d1c46 45%, #3221a8 100%)",
    accentGradient: "linear-gradient(135deg, #6d8dff 0%, #4c2ee0 100%)",
    swatch: ["#0d1c46", "#6d8dff"],
    vars: {
      "--surface": "8 17 43",
      "--surface-elevated": "15 27 63",
      "--border": "40 57 110",
      "--foreground": "237 241 255",
      "--muted-foreground": "155 168 208",
      "--accent": "109 141 255",
      "--accent-foreground": "6 12 38",
      "--ring": "109 141 255",
    },
    chartColors: ["#6d8dff", "#4c2ee0", "#9bb2ff", "#22d3ee", "#818cf8", "#1e3a8a", "#c7d2fe"],
  },
  {
    id: "sunset-burgundy",
    name: "Sunset Burgundy",
    tagline: "Wine Red to Warm Rose",
    backgroundGradient: "linear-gradient(135deg, #23070f 0%, #4a0f22 45%, #8c2f4a 100%)",
    accentGradient: "linear-gradient(135deg, #ff8fa3 0%, #c9184a 100%)",
    swatch: ["#4a0f22", "#ff8fa3"],
    vars: {
      "--surface": "35 10 18",
      "--surface-elevated": "54 16 30",
      "--border": "97 36 57",
      "--foreground": "255 241 244",
      "--muted-foreground": "212 165 178",
      "--accent": "255 143 163",
      "--accent-foreground": "48 8 19",
      "--ring": "255 143 163",
    },
    chartColors: ["#ff8fa3", "#c9184a", "#ffccd5", "#a4133c", "#f472b6", "#800f2f", "#fecdd3"],
  },
  {
    id: "modern-minimal-glass",
    name: "Modern Minimal Glass",
    tagline: "Monochrome Obsidian to Slate Frost",
    backgroundGradient: "linear-gradient(135deg, #0b0b0d 0%, #1b1d21 45%, #4d545e 100%)",
    accentGradient: "linear-gradient(135deg, #e2e8f0 0%, #94a3b8 100%)",
    swatch: ["#1b1d21", "#e2e8f0"],
    vars: {
      "--surface": "16 17 20",
      "--surface-elevated": "27 29 33",
      "--border": "62 67 75",
      "--foreground": "241 245 249",
      "--muted-foreground": "160 167 178",
      "--accent": "226 232 240",
      "--accent-foreground": "16 17 20",
      "--ring": "226 232 240",
    },
    chartColors: ["#e2e8f0", "#94a3b8", "#cbd5e1", "#64748b", "#f8fafc", "#475569", "#a8b3c1"],
  },
];

export const DEFAULT_THEME_ID: ThemeId = "executive-gold";

export function getTheme(id: ThemeId | undefined): ThemeDefinition {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}
