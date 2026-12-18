"use client";
/**
 * Guard against losing unsaved work. While `dirty`:
 * - closing or reloading the tab asks the browser's own "Leave site?" question;
 * - clicking any in-app link (tab bar, breadcrumb, header) is held, and `leaving` is set
 *   so the screen can ask first. `leave()` carries on to where the person was going;
 *   `stay()` drops it.
 * Screens call `request(go)` for their own exits (e.g. Cancel), with what leaving does.
 *
 * The browser's own Back button isn't intercepted: the App Router gives no hook for it.
 */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function useLeaveGuard(dirty: boolean) {
  const router = useRouter();
  const [leaving, setLeaving] = useState<null | (() => void)>(null);
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  useEffect(() => {
    if (!dirty) return;
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      e.returnValue = "";
    };
    // Capture phase on document runs before React's root listener, so the link's own
    // client-side navigation never starts.
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.origin !== window.location.origin) return;
      if (a.getAttribute("href")?.startsWith("#")) return;
      e.preventDefault();
      e.stopPropagation();
      const href = a.pathname + a.search + a.hash;
      setLeaving(() => () => router.push(href));
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty, router]);

  return {
    leaving: leaving !== null,
    /** Leave now if nothing would be lost, otherwise ask first. */
    request: (go: () => void) => (dirtyRef.current ? setLeaving(() => go) : go()),
    leave: () => {
      const go = leaving;
      setLeaving(null);
      go?.();
    },
    stay: () => setLeaving(null),
  };
}
