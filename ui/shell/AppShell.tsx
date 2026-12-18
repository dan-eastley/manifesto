"use client";
/** Client gate: signed in → has a name → has a manifesto; then header + tabs. */
import { useAuth } from "@clerk/nextjs";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { View } from "react-native";
import { t } from "@/config/i18n";
import { ErrorState, OfflineBanner, Skeleton } from "../components/states";
import { routes, useNav } from "../platform/nav";
import { useTRPC } from "../trpc";
import { Header } from "./Header";
import { SessionProvider } from "./session";
import { TabBar } from "./TabBar";

export function useMe() {
  const trpc = useTRPC();
  const { isLoaded, isSignedIn } = useAuth();
  const q = useQuery({ ...trpc.me.queryOptions(), enabled: isLoaded && !!isSignedIn });
  return { ...q, isLoaded, isSignedIn };
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const nav = useNav();
  const me = useMe();
  const data = me.data;
  const needsAuth = me.isLoaded && !me.isSignedIn;
  const needsOrientation = !!data && (!data.user?.displayName || !data.membership);

  useEffect(() => {
    if (needsAuth) nav.replace(routes.welcome);
    else if (needsOrientation) nav.replace(routes.orientation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsAuth, needsOrientation]);

  if (me.isError) {
    return (
      <View className="flex-1 px-5">
        <ErrorState onRetry={() => void me.refetch()} />
      </View>
    );
  }
  if (!data?.user || !data.membership || needsAuth) {
    return (
      <View className="w-full max-w-content flex-1 self-center px-5 pt-10">
        <Skeleton lines={4} />
      </View>
    );
  }
  return (
    <SessionProvider user={data.user} membership={data.membership}>
      <View className="min-h-screen flex-1">
        {/* Plain element: a skip link must be the first stop in tab order. */}
        <a href="#main" className="mf-skip">
          {t("common.skipToContent")}
        </a>
        <OfflineBanner />
        <Header />
        <View role="main" nativeID="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </View>
        <TabBar />
      </View>
    </SessionProvider>
  );
}
