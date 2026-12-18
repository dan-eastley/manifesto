"use client";
/**
 * The tutorial is shown once after orientation and on demand from Settings, so
 * its code (and the horizontal pager) loads only when it is first shown.
 */
import { lazy, Suspense, type ComponentProps } from "react";
import { Skeleton } from "./states";

const Tutorial = lazy(() => import("./Tutorial").then((m) => ({ default: m.Tutorial })));

export function LazyTutorial(props: ComponentProps<typeof Tutorial>) {
  return (
    <Suspense fallback={<Skeleton lines={2} />}>
      <Tutorial {...props} />
    </Suspense>
  );
}
