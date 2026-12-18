"use client";
/**
 * Navigation abstraction — screens never import next/navigation directly, so the
 * same screens can be mounted by Expo Router on native later (/mobile).
 */
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";

export const routes = {
  welcome: "/welcome",
  orientation: "/orientation",
  home: "/home",
  manifesto: "/manifesto",
  node: (id: string) => `/manifesto/node/${id}`,
  editNode: (id: string) => `/manifesto/node/${id}/edit`,
  newNode: (type: "strategy" | "principle" | "guardrail", parentId?: string | null) =>
    `/manifesto/new?type=${type}${parentId ? `&parent=${parentId}` : ""}`,
  checkins: "/checkins",
  checkin: (level: string) => `/checkins/${level}`,
  checkinHistory: (id: string) => `/checkins/history/${id}`,
  activity: "/manifesto?section=activity",
  settings: "/settings",
  invite: "/settings/invite",
} as const;

export function useNav() {
  const router = useRouter();
  return {
    push: (href: string) => router.push(href),
    replace: (href: string) => router.replace(href),
    prefetch: (href: string) => router.prefetch(href),
    back: (fallback?: string) => {
      if (typeof window !== "undefined" && window.history.length > 1) router.back();
      else router.replace(fallback ?? routes.home);
    },
  };
}

type PressEvent = {
  metaKey?: boolean;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  button?: number;
  preventDefault?: () => void;
  nativeEvent?: { metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; button?: number };
};

/** Cmd/Ctrl/Shift-click or a non-primary button: let the browser open a new tab or window. */
function wantsNewContext(e: PressEvent | undefined) {
  const n = e?.nativeEvent ?? e;
  return !!(n?.metaKey || n?.ctrlKey || n?.shiftKey || (n?.button ?? 0) !== 0);
}

/**
 * Props that turn a Pressable into a real link: on web RNW renders an <a href>,
 * so links can be opened in a new tab, copied and announced as links. A plain
 * click stays a client-side navigation, and the route is prefetched on hover or
 * focus. Spread onto a Pressable: `<Pressable {...link(routes.home)}>`.
 */
export function useLink() {
  const router = useRouter();
  return (href: string) => ({
    // `href` isn't in React Native's Pressable types; RNW forwards it to the element.
    ...({ href } as object),
    role: "link" as const,
    // RN types the press as a touch event; on web RNW passes the DOM click event.
    onPress: (event: unknown) => {
      const e = event as PressEvent | undefined;
      if (wantsNewContext(e)) return;
      e?.preventDefault?.();
      router.push(href);
    },
    onHoverIn: () => router.prefetch(href),
    onFocus: () => router.prefetch(href),
  });
}

export const usePath = () => usePathname() ?? "/";

export function useParam(name: string): string | undefined {
  const p = useParams();
  const v = p?.[name];
  return Array.isArray(v) ? v[0] : v;
}

export function useSearchParam(name: string): string | null {
  return useSearchParams()?.get(name) ?? null;
}
