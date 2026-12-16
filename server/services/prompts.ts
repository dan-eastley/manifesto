/**
 * Conversation prompts (§2.10). Derived on completion; always optional, never a verdict.
 * Pure — unit tested. Copy is resolved client-side from config/locale `prompts.*`.
 */
import { findOption, type PromptKey } from "../../config/questions";
import type { Author, Level } from "../../config/constants";

export type Prompt = {
  key: PromptKey;
  nodeId: string | null;
  nodeName: string | null;
  /** Celebrations are surfaced as prominently as concerns (UC-13). */
  tone: "celebrate" | "tend";
};

export type SessionEntry = {
  nodeId: string;
  nodeName: string;
  growth: number;
  answers?: Record<string, string>;
};

export type PartnerEntry = { nodeId: string; author: Author; growth: number };

export function derivePrompts(args: {
  level: Level;
  author: Author;
  entries: SessionEntry[];
  /** Same-level, same-period entries already recorded by the *other* member. */
  partnerEntries: PartnerEntry[];
  divergent: boolean;
}): Prompt[] {
  const { level, author, entries, partnerEntries, divergent } = args;
  const out: Prompt[] = [];
  const seen = new Set<string>();
  const push = (p: Prompt) => {
    const id = `${p.key}:${p.nodeId ?? ""}`;
    if (!seen.has(id)) {
      seen.add(id);
      out.push(p);
    }
  };

  for (const e of entries) {
    const base = { nodeId: e.nodeId, nodeName: e.nodeName };
    // Mismatch: only meaningful between the two members (a Together entry is one voice).
    if (author !== "together") {
      const other = partnerEntries.find((p) => p.nodeId === e.nodeId && p.author !== author && p.author !== "together");
      if (other && other.growth !== e.growth) push({ key: "mismatch", ...base, tone: "tend" });
    }
    if (e.growth <= -1) push({ key: "wilting", ...base, tone: "tend" });
    for (const [q, opt] of Object.entries(e.answers ?? {})) {
      const prompt = findOption(level, q, opt)?.prompt;
      if (prompt) push({ key: prompt, ...base, tone: "tend" });
    }
    if (e.growth === 2) push({ key: "thriving", ...base, tone: "celebrate" });
  }
  if (divergent) push({ key: "divergence", nodeId: null, nodeName: null, tone: "tend" });
  return out;
}
