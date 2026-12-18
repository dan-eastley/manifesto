/**
 * One colour per voice in charts and tables (v1.6, DECISIONS D-3): Together has its own, and each
 * member takes the next member colour in join order. The colours mark identity only, never rank,
 * and are validated as a set on the dark data card (contrast and colour-blind separation).
 * A solo Manifesto's "overall" series is the one member's, so it wears member one's colour.
 */
import { MEMBER_REFS } from "@/config/constants";
import { C } from "@/ui/palette";

export type Voice = "together" | "overall" | (typeof MEMBER_REFS)[number];

export function voiceColour(voice: Voice): string {
  if (voice === "together") return C.seriesTogether;
  const i = voice === "overall" ? 0 : MEMBER_REFS.indexOf(voice);
  return C.seriesMembers[i % C.seriesMembers.length]!;
}
