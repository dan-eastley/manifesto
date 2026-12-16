"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Text, View } from "react-native";

const ToastContext = createContext<(msg: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

/** Quiet, polite confirmations (aria-live). */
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
      <View aria-live="polite" pointerEvents="none" className="absolute bottom-24 left-0 right-0 items-center px-4">
        {msg ? (
          <View className="rounded-full bg-ink px-4 py-2">
            <Text className="font-sans text-sm text-paper">{msg}</Text>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}
