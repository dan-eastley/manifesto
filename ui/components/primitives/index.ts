/**
 * Presentational primitives (RN → web via RNW + NativeWind). No domain copy here —
 * callers pass strings from the locale layer.
 *
 * Visual language (Blueprint v1.2, re-coloured in v1.3): warm cream canvas over the landscape,
 * cream rounded cards, two landscape greens for buttons, no hairline borders on items,
 * sentence-case buttons, small olive "carats", and an 8px spacing grid
 * (spacing classes are even steps: 2 = 8px, 4 = 16px, 6 = 24px…).
 *
 * One component (or close family) per file; import from here.
 */
export { Screen, Page, ButtonRow, Divider } from "./layout";
export { Heading, PageTitle, Body, Small, Label } from "./text";
export { Card, DataPanel, IconPlaceholder, Stat } from "./Card";
export { Button } from "./Button";
export { Breadcrumb, RowLink } from "./links";
export { TextField, type TextInputRef } from "./TextField";
export { BulletListField, toBullets } from "./BulletListField";
export { RadioGroup, Segmented, type Option } from "./choice";
export { ActivitySection, Collapsible } from "./Collapsible";
