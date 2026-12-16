import { Suspense } from "react";
import { OnboardingScreen } from "@/ui/screens/OnboardingScreen";

export default function Page() {
  return (
    <Suspense>
      <OnboardingScreen />
    </Suspense>
  );
}
