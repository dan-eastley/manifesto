import { Suspense } from "react";
import { NodeEditorScreen } from "@/ui/screens/NodeEditorScreen";

export default function Page() {
  return (
    <Suspense>
      <NodeEditorScreen />
    </Suspense>
  );
}
