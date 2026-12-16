import { en, type Locale } from "./locale/en";

type Leaves<T, P extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends Record<string, unknown>
      ? Leaves<T[K], `${P}${K}.`>
      : never;
}[keyof T & string];

/** Every valid translation key, e.g. "home.welcomeBack". */
export type TKey = Leaves<Locale>;
export type TVars = Record<string, string | number>;

const locales: Record<string, Locale> = { en };
let active: Locale = en;

export function setLocale(code: string) {
  active = locales[code] ?? en;
}

function lookup(key: string): string | undefined {
  let node: unknown = active;
  for (const part of key.split(".")) {
    if (node && typeof node === "object" && part in node) node = (node as Record<string, unknown>)[part];
    else return undefined;
  }
  return typeof node === "string" ? node : undefined;
}

export function interpolate(template: string, vars?: TVars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** Typed translation. */
export function t(key: TKey, vars?: TVars): string {
  return interpolate(lookup(key) ?? key, vars);
}

/** Dynamic-key translation (keys built from enums at runtime). Falls back to the key. */
export function tx(key: string, vars?: TVars): string {
  return interpolate(lookup(key) ?? key, vars);
}
