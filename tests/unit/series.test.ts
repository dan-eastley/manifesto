import { describe, expect, it } from "vitest";
import { MEMBER_REFS } from "@/config/constants";
import { voiceColour } from "@/ui/components/series";
import { C } from "@/ui/palette";

describe("voiceColour", () => {
  it("gives Together its own colour", () => {
    expect(voiceColour("together")).toBe(C.seriesTogether);
  });

  it("gives each member a distinct colour, in join order", () => {
    const colours = MEMBER_REFS.map((m) => voiceColour(m));
    expect(colours).toEqual(C.seriesMembers.slice(0, MEMBER_REFS.length));
    expect(new Set([...colours, C.seriesTogether]).size).toBe(MEMBER_REFS.length + 1);
  });

  it("draws a solo Manifesto's series in member one's colour", () => {
    expect(voiceColour("overall")).toBe(voiceColour("member_one"));
  });

  it("allows for four people", () => {
    expect(C.seriesMembers).toHaveLength(4);
  });
});
