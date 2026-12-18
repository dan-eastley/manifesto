"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Text, View, type ViewStyle } from "react-native";

/** Pinned to the viewport, not the page, so it shows wherever you've scrolled to. */
const FIXED = { position: "fixed" } as unknown as ViewStyle;

const ToastContext = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** Quiet, polite confirmations (aria-live), just below the header so they never cover a page title (R12), clear of the keyboard and tab bar. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 3500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <View
        aria-live="polite"
        pointerEvents="none"
        style={FIXED}
        className="left-0 right-0 top-[calc(4.5rem+env(safe-area-inset-top))] z-50 items-center px-4"
      >
        {msg ? (
          <View className="rounded-full bg-ink px-4 py-2">
            <Text className="font-sans text-sm text-paper">{msg}</Text>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}
