// /ads.txt – ADSENSE_CLIENT berilsa haqiqiy yozuv, aks holda izohga olingan namuna
import { adsenseClient } from "@/lib/site";

export const dynamic = "force-dynamic";

export function GET() {
  const client = adsenseClient();
  const body = client
    ? `google.com, ${client.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`
    : [
        "# ads.txt – placeholder. No publisher ID is configured yet.",
        "# TODO: set ADSENSE_CLIENT=ca-pub-XXXXXXXXXXXXXXXX in the server .env and recreate the frontend container;",
        "# this file will then serve the real line automatically:",
        "# google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0",
        "",
      ].join("\n");
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
