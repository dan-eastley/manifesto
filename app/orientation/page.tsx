import { Suspense } from "react";
import { OrientationLoading, OrientationScreen } from "@/ui/screens/OrientationScreen";

export default function Page() {
  return (
    <Suspense fallback={<OrientationLoading />}>
      <OrientationScreen />
    </Suspense>
  );
}
