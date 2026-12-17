"use client";
/** Simple line icons. Always paired with visible text or an a11y label by callers (§9). */
import Svg, { Circle, Line, Path } from "react-native-svg";

export type IconName = "home" | "tree" | "checkins" | "activity" | "cog" | "horizon" | "path" | "root" | "sprout" | "leaf" | "plus";

const stroke = {
  stroke: "currentColor",
  strokeWidth: 1.8,
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function Icon({ name, size = 22, color = "#4F6B47" }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" color={color} aria-hidden>
      {name === "home" && <Path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" {...stroke} />}
      {name === "tree" && (
        <>
          <Path d="M12 21v-7" {...stroke} />
          <Path d="M12 14c-4 0-6-2.5-6-5.5S8.5 3 12 3s6 2.5 6 5.5-2 5.5-6 5.5z" {...stroke} />
          <Path d="M12 17l-3-2M12 16l3-2" {...stroke} />
        </>
      )}
      {name === "checkins" && (
        <>
          <Circle cx={12} cy={12} r={8.5} {...stroke} />
          <Path d="M8.5 12.5l2.3 2.3 4.7-5" {...stroke} />
        </>
      )}
      {name === "activity" && <Path d="M4 6h16M4 12h10M4 18h13" {...stroke} />}
      {name === "cog" && (
        <>
          <Circle cx={12} cy={12} r={3} {...stroke} />
          <Path
            d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"
            {...stroke}
          />
        </>
      )}
      {name === "horizon" && (
        <>
          <Path d="M3 17h18" {...stroke} />
          <Path d="M6.5 17a5.5 5.5 0 0 1 11 0" {...stroke} />
          <Path d="M12 6.5V8M6.2 9.2l1 1M17.8 9.2l-1 1" {...stroke} />
        </>
      )}
      {name === "path" && <Path d="M6 21c0-5 12-4 12-9S9 8 9 3" {...stroke} />}
      {name === "root" && (
        <>
          <Path d="M12 3v9" {...stroke} />
          <Path d="M12 12c0 4-4 4-5 8M12 12c0 4 4 4 5 8M12 12v9" {...stroke} />
        </>
      )}
      {name === "sprout" && (
        <>
          <Path d="M12 21v-8" {...stroke} />
          <Path d="M12 13C12 9 9 7 5 7c0 4 3 6 7 6zM12 11c0-3.5 2.5-5.5 7-5.5 0 3.5-2.5 5.5-7 5.5z" {...stroke} />
        </>
      )}
      {name === "leaf" && (
        <>
          <Path d="M5 19C5 10 10 5 20 4c-1 10-6 15-15 15z" {...stroke} />
          <Line x1={5} y1={19} x2={13} y2={11} {...stroke} />
        </>
      )}
      {name === "plus" && <Path d="M12 5v14M5 12h14" {...stroke} />}
    </Svg>
  );
}

export const NODE_ICON = { strategy: "horizon", principle: "path", guardrail: "root" } as const;
export const LEVEL_ICON = { reflection: "sprout", retrospective: "leaf", seasonal: "tree" } as const;
