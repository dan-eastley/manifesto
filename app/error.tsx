"use client";
/**
 * Route error boundary: reports the render error to Vercel Logs, then offers a retry.
 * A stale-deploy chunk error reloads onto the new build once instead.
 */
import { useEffect } from "react";
import { View } from "react-native";
import { ErrorState } from "@/ui/components/states";
import { reportError } from "@/ui/platform/report";
import { recoverFromStaleDeploy } from "@/ui/platform/staleDeploy";

export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (!recoverFromStaleDeploy(error)) reportError("render", error, { digest: error.digest });
  }, [error]);
  return (
    <View className="w-full max-w-content flex-1 self-center px-5">
      <ErrorState onRetry={reset} />
    </View>
  );
}
