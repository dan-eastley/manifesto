/**
 * Copy composition from the locale layer. Activity is told from the active
 * author's point of view; `together` reads "You both" (DECISIONS.md).
 */
import type { Author, Level, MemberRef, NodeType } from "@/config/constants";
import { LAYERS } from "@/config/constants";
import { t, tx } from "@/config/i18n";

export type MemberLite = { memberRef: MemberRef; displayName: string; isMe?: boolean };

export function nameOf(members: MemberLite[], ref: MemberRef | null | undefined) {
  return members.find((m) => m.memberRef === ref)?.displayName || t("author.unknown");
}

/** Label for an author in the header / switcher. */
export function authorLabel(members: MemberLite[], author: Author) {
  return author === "together" ? t("author.together") : nameOf(members, author);
}

/** Who did it, from the active author's point of view. */
export function who(members: MemberLite[], author: Author, active: Author) {
  if (author === "together") return t("author.youBoth");
  if (author === active) return t("author.you");
  return nameOf(members, author);
}

export const termOf = (type: NodeType) => tx(`terms.${({ strategy: "horizon", principle: "path", guardrail: "root" } as const)[type]}`);
export const termsOf = (type: NodeType) => tx(`terms.${({ strategy: "horizons", principle: "paths", guardrail: "roots" } as const)[type]}`);
export const levelName = (level: Level) => tx(`terms.${level}`);

export function timePhrase(type: NodeType, value: number) {
  const unit = LAYERS[type].unit;
  if (unit === "day" && value === 1) return t("timeUnits.dayOne");
  const word = tx(`timeUnits.${unit}.${value === 1 ? "one" : "other"}`);
  return tx(`timeUnits.${unit}.next`, { count: value, unit: word });
}

export function whenPhrase(daysUntil: number | null) {
  if (daysUntil === null || daysUntil <= 0) return t("when.today");
  if (daysUntil === 1) return t("when.tomorrow");
  if (daysUntil >= 14) return t("when.inWeeks", { count: Math.round(daysUntil / 7) });
  return t("when.inDays", { count: daysUntil });
}

export function ownershipLabel(members: MemberLite[], ownership: "shared" | "individual", ownerRef: MemberRef | null, paired: boolean) {
  if (ownership === "shared") return t("ownership.shared");
  return paired ? t("ownership.personalOf", { name: nameOf(members, ownerRef) }) : t("ownership.individual");
}

export type TraceItem = {
  action: "created" | "updated" | "removed" | "joined" | "checked_in";
  author: Author;
  nodeType: NodeType | null;
  nodeName: string | null;
  changes: { cascade?: number; level?: Level; count?: number } | null;
};

export function traceLine(members: MemberLite[], item: TraceItem, active: Author) {
  const w = who(members, item.author, active);
  switch (item.action) {
    case "joined":
      return t("trace.joined", { who: item.author === active ? t("author.you") : nameOf(members, item.author as MemberRef) });
    case "checked_in":
      return t("trace.checked_in", { who: w, level: item.changes?.level ? levelName(item.changes.level) : "" });
    case "removed":
      return tx(item.changes?.cascade ? "trace.removedWithChildren" : "trace.removed", {
        who: w,
        term: item.nodeType ? tx(`trace.termArticle.${item.nodeType}`) : "",
        name: item.nodeName ?? "",
      });
    default:
      return tx(`trace.${item.action}`, {
        who: w,
        term: item.nodeType ? tx(`trace.termArticle.${item.nodeType}`) : "",
        name: item.nodeName ?? "",
      });
  }
}

export function promptText(p: { key: string; nodeName: string | null }, author: Author) {
  const key = p.key === "thriving" && author === "together" ? "prompts.thrivingTogether" : `prompts.${p.key}`;
  return tx(key, { name: p.nodeName ?? "" });
}

// Formatters are built once: constructing Intl objects per render is slow.
const SHORT_DATE = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });
const LONG_DATE = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const DATE_TIME = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

/** "3 Mar" */
export const shortDate = (d: Date) => SHORT_DATE.format(d);
/** "Tuesday 3 March" */
export const longDate = (d: Date) => LONG_DATE.format(d);
/** "Tue 3 Mar, 14:05" */
export const dateTime = (d: Date) => DATE_TIME.format(d);
