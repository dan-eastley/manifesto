"use client";
/**
 * The "harmony" table used by the Manifesto (entries per layer) and Check-Ins (Check-Ins per
 * level) pages: a share bar across the voices, then one row per layer or level with a count per
 * voice. On a dark data card, each voice in its own colour (v1.6). Counts only, never a score.
 */
import { Text, View } from "react-native";
import { DataCard } from "./primitives";
import { Icon, type IconName } from "./icons";
import { ShareBar, Swatch } from "./ShareBar";

export type ShareColumn = { key: string; colour: string; kicker?: string; label: string; a11y: string };
export type ShareRow = { key: string; icon: IconName; label: string };

export function ShareTable({
  title,
  tagline,
  rows,
  cols,
  count,
  cellA11y,
}: {
  title: string;
  tagline: string;
  rows: ShareRow[];
  cols: ShareColumn[];
  count: (row: string, col: string) => number;
  /** Screen-reader text for one cell, e.g. "2 Horizons, Together". */
  cellA11y: (row: string, col: ShareColumn, count: number) => string;
}) {
  const colTotal = (col: string) => rows.reduce((a, r) => a + count(r.key, col), 0);
  return (
    <DataCard title={title} tagline={tagline}>
      <View className="mt-2">
        <ShareBar parts={cols.map((c) => ({ key: c.key, colour: c.colour, count: colTotal(c.key) }))} />
        <View role="table" aria-label={title} className="mt-4 border-t border-night-line pt-2">
          <View role="row" className="flex-row items-end pb-2">
            <View className="w-32" />
            {cols.map((c) => (
              <View key={c.key} role="columnheader" aria-label={c.a11y} className="mx-1 flex-1 items-center">
                {c.kicker ? (
                  <Text numberOfLines={1} className="font-sans text-xs text-night-muted">
                    {c.kicker}
                  </Text>
                ) : null}
                <View className="flex-row items-center">
                  <Swatch colour={c.colour} />
                  <Text numberOfLines={1} className="ml-1 font-sans text-xs font-semibold text-paper">
                    {c.label}
                  </Text>
                </View>
              </View>
            ))}
          </View>
          {rows.map((r) => (
            <View key={r.key} role="row" className="h-12 flex-row items-center border-t border-night-line">
              <View role="rowheader" className="w-32 flex-row items-center">
                <Icon name={r.icon} size={16} />
                <Text numberOfLines={1} className="ml-2 flex-1 font-sans text-sm text-paper">
                  {r.label}
                </Text>
              </View>
              {cols.map((c) => {
                const n = count(r.key, c.key);
                return (
                  <View key={c.key} role="cell" aria-label={cellA11y(r.key, c, n)} className="mx-1 flex-1 items-center">
                    <Text className={`font-serif text-lg tabular-nums ${n === 0 ? "text-night-muted" : "text-paper"}`}>{n}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>
    </DataCard>
  );
}
