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
    back: (fallback?: string) => {
      if (typeof window !== "undefined" && window.history.length > 1) router.back();
      else router.replace(fallback ?? routes.home);
    },
  };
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
