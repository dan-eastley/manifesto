"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { useState } from "react";
import superjson from "superjson";
import type { AppRouter } from "@/server/routers";
import { TRPCProvider } from "../trpc";
import { ToastProvider } from "../components/Toast";
import { OnlineProvider } from "./online";

/** No retry for domain errors (they're answers, not glitches); calm retries otherwise. */
function retry(count: number, error: unknown) {
  const code = (error as { data?: { code?: string } })?.data?.code;
  if (code && code !== "INTERNAL_SERVER_ERROR") return false;
  return count < 2;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // Correctness backstop for realtime (§4.9): refetch on focus / reconnect.
          queries: { staleTime: 15_000, refetchOnWindowFocus: true, refetchOnReconnect: true, retry },
          mutations: { retry: false },
        },
      }),
  );
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: "/api/trpc", transformer: superjson })] }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        <OnlineProvider>
          <ToastProvider>{children}</ToastProvider>
        </OnlineProvider>
      </TRPCProvider>
    </QueryClientProvider>
  );
}
