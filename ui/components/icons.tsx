"use client";
/** Simple line icons. Always paired with visible text or an a11y label by callers (§9). */
import Svg, { Circle, Line, Path } from "react-native-svg";
import { C } from "@/ui/palette";

export type IconName =
  | "home"
  | "tree"
  | "checkins"
  | "activity"
  | "cog"
  | "horizon"
  | "path"
  | "root"
  | "sprout"
  | "leaf"
  | "plus"
  // Carats: small inline accents (bullets, button arrows, breadcrumbs, edit).
  | "pencil"
  | "arrow"
  | "back"
  | "bullet"
  | "calendar"
  | "heart"
  | "chevronDown"
  | "chevronUp";

/** Sage accent used for carats. Decorative only — always paired with text. */
export const CARAT_COLOR = C.olive;

const stroke = {
  stroke: "currentColor",
  strokeWidth: 1.8,
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function Icon({ name, size = 24, color = C.moss }: { name: IconName; size?: number; color?: string }) {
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
      {name === "pencil" && <Path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3" {...stroke} />}
      {name === "arrow" && <Path d="M5 12h14M13 6l6 6-6 6" {...stroke} />}
      {name === "back" && <Path d="M15 5l-7 7 7 7" {...stroke} />}
      {name === "bullet" && <Path d="M6 18C6 11 10 7 18 6c-1 8-5 12-12 12z" {...stroke} />}
      {name === "calendar" && (
        <>
          <Path d="M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" {...stroke} />
          <Path d="M4 10h16M8 3v4M16 3v4" {...stroke} />
        </>
      )}
      {name === "heart" && <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" {...stroke} />}
      {name === "chevronDown" && <Path d="M6 9l6 6 6-6" {...stroke} />}
      {name === "chevronUp" && <Path d="M6 15l6-6 6 6" {...stroke} />}
    </Svg>
  );
}

/** A small sage carat (16px by default, on the 8px grid). */
export function Carat({ name, size = 16, color = CARAT_COLOR }: { name: IconName; size?: number; color?: string }) {
  return <Icon name={name} size={size} color={color} />;
}

export const NODE_ICON = { strategy: "horizon", principle: "path", guardrail: "root" } as const;
export const LEVEL_ICON = { reflection: "sprout", retrospective: "leaf", seasonal: "tree" } as const;
