/**
 * Domain constants and tunables (Blueprint §2, §5, Appendix E).
 * Backend terms live here; the UI translates them through config/locale.
 */

export const NODE_TYPES = ["strategy", "principle", "guardrail"] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export const HORIZON_UNITS = ["year", "month", "day"] as const;
export type HorizonUnit = (typeof HORIZON_UNITS)[number];

export const OWNERSHIP = ["shared", "individual"] as const;
export type Ownership = (typeof OWNERSHIP)[number];

export const MEMBER_REFS = ["member_one", "member_two"] as const;
export type MemberRef = (typeof MEMBER_REFS)[number];

export const AUTHORS = ["member_one", "member_two", "together"] as const;
export type Author = (typeof AUTHORS)[number];

export const RHYTHMS = ["gentle", "steady", "active"] as const;
export type Rhythm = (typeof RHYTHMS)[number];
export const DEFAULT_RHYTHM: Rhythm = "steady";

export const LEVELS = ["reflection", "retrospective", "seasonal"] as const;
export type Level = (typeof LEVELS)[number];

export const ACTIVITY_ACTIONS = ["created", "updated", "removed", "joined", "checked_in"] as const;
export type ActivityAction = (typeof ACTIVITY_ACTIONS)[number];

/** Per-layer rules: parent, fixed time unit, editable value range, score weight, check-in level. */
export const LAYERS: Record<
  NodeType,
  {
    parent: NodeType | null;
    unit: HorizonUnit;
    min: number;
    max: number;
    defaultValue: number;
    multiplier: number;
    level: Level;
  }
> = {
  strategy: { parent: null, unit: "year", min: 1, max: 10, defaultValue: 5, multiplier: 5, level: "seasonal" },
  principle: { parent: "strategy", unit: "month", min: 1, max: 12, defaultValue: 6, multiplier: 3, level: "retrospective" },
  guardrail: { parent: "principle", unit: "day", min: 1, max: 365, defaultValue: 1, multiplier: 1, level: "reflection" },
};

export const LEVEL_NODE_TYPE: Record<Level, NodeType> = {
  reflection: "guardrail",
  retrospective: "principle",
  seasonal: "strategy",
};

/** Five-point growth scale (§2.7). */
export const GROWTH_STATES = ["thriving", "growing", "sprouting", "wilting", "perishing"] as const;
export type GrowthState = (typeof GROWTH_STATES)[number];
export const GROWTH_SCORE: Record<GrowthState, number> = {
  thriving: 2,
  growing: 1,
  sprouting: 0,
  wilting: -1,
  perishing: -2,
};
export const GROWTH_ICON: Record<GrowthState, string> = {
  thriving: "🌳",
  growing: "🌿",
  sprouting: "🌱",
  wilting: "🍂",
  perishing: "🥀",
};
export function growthStateFromScore(score: number): GrowthState {
  const found = GROWTH_STATES.find((s) => GROWTH_SCORE[s] === score);
  if (!found) throw new Error(`Invalid growth score ${score}`);
  return found;
}

/** Membership & invites (§7). */
export const MAX_MEMBERS = 2;
export const INVITE_TTL_DAYS = 5;
/** Unambiguous alphabet (no 0/O/1/I/L). 8 chars ≈ 40 bits. Displayed as XXXX-XXXX. */
export const INVITE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const INVITE_CODE_LENGTH = 8;

/** Presence (§4.9; Appendix F #2 — default chosen, see DECISIONS.md). */
export const PRESENCE_HEARTBEAT_MS = 30_000;
export const PRESENCE_TIMEOUT_MS = 90_000;

/** Trends (§2.8; Appendix F #8 — default chosen, see DECISIONS.md). */
export const TREND = {
  /** Window compared against the previous equivalent window. */
  windowDays: 28,
  /** Sparkline buckets (weekly) shown on the trend card. */
  bucketDays: 7,
  bucketCount: 8,
  /** Normalised-score band treated as "on the line" / "steady". */
  deadband: 0.25,
} as const;

export const ACTIVITY_PAGE_SIZE = 20;
