import { Suspense } from "react";
import { OrientationScreen } from "@/ui/screens/OrientationScreen";

export default function Page() {
  return (
    <Suspense>
      <OrientationScreen />
    </Suspense>
  );
}
