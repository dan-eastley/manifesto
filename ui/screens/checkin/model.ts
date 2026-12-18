/** Check-In flow model: the steps of a session and the draft kept on this device. */
import type { Level } from "@/config/constants";
import type { AppRouter } from "@/server/routers";
import type { inferRouterOutputs } from "@trpc/server";

type Out = inferRouterOutputs<AppRouter>;
export type SessionData = Out["checkin"]["session"];
export type Prompts = Out["checkin"]["record"]["prompts"];
export type Item = SessionData["items"][number];
export type Entry = { growth?: number; answers: Record<string, string> };
export type Draft = { step: number; entries: Record<string, Entry> };
export type Step = { item: number; kind: "growth" | "retro" | "question" | "between"; question?: string };

export const draftKey = (manifestoId: string, level: Level, author: string) => `checkin:${manifestoId}:${level}:${author}`;

export function buildSteps(level: Level, data: SessionData): Step[] {
  return data.items.flatMap((_, i): Step[] => {
    if (level === "reflection") return [{ item: i, kind: "growth" }];
    if (level === "retrospective") return [{ item: i, kind: "retro" }];
    // Seasonal: one Horizon at a time. "Is this shared fairly between us?" only applies to Together items.
    const item = data.items[i]!;
    const questions = data.questions.filter((q) => item.ownership === "shared" || q.key !== "balance");
    const between: Step[] = i < data.items.length - 1 ? [{ item: i, kind: "between" }] : [];
    return [{ item: i, kind: "growth" }, ...questions.map((q) => ({ item: i, kind: "question" as const, question: q.key })), ...between];
  });
}
