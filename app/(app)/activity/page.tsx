import { redirect } from "next/navigation";

/** Activity now lives at the bottom of the Manifesto page (Blueprint v1.2). Old links land there. */
export default function Page() {
  redirect("/manifesto?section=activity");
}
