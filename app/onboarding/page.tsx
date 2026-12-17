import { redirect } from "next/navigation";

/** v1.2: "Orientation" became "Orientation". Keep old links working. */
export default function LegacyOrientationRedirect() {
  redirect("/orientation");
}
