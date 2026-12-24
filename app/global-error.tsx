"use client";
/**
 * Last-resort boundary (the root layout itself failed): plain HTML, no providers,
 * so it can't fail the same way. Reports to Vercel Logs and offers a reload.
 */
import { useEffect } from "react";
import { t } from "@/config/i18n";
import { reportError } from "@/ui/platform/report";
import { recoverFromStaleDeploy } from "@/ui/platform/staleDeploy";

export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    if (!recoverFromStaleDeploy(error)) reportError("render", error, { digest: error.digest });
  }, [error]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 32, textAlign: "center" }}>
        <h1 style={{ fontSize: 22, fontWeight: 500 }}>{t("states.errorTitle")}</h1>
        <p>{t("states.errorBody")}</p>
        <button type="button" onClick={() => location.reload()} style={{ marginTop: 16, padding: "12px 20px", minHeight: 48 }}>
          {t("states.retry")}
        </button>
      </body>
    </html>
  );
}
