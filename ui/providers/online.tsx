"use client";
import { onlineManager } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState } from "react";

const OnlineContext = createContext(true);
export const useOnline = () => useContext(OnlineContext);

/** Offline: read from cache, gentle banner, writes paused (§9). */
export function OnlineProvider({ children }: { children: React.ReactNode }) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    return onlineManager.subscribe((o) => setOnline(o));
  }, []);
  return <OnlineContext.Provider value={online}>{children}</OnlineContext.Provider>;
}
