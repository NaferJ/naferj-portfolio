import Script from "next/script";
import { Analytics as VercelAnalytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

export function Analytics() {
  if (!umamiWebsiteId) {
    return (
      <>
        <VercelAnalytics />
        <SpeedInsights />
      </>
    );
  }
  return <Script src="/u/script.js" data-website-id={umamiWebsiteId} data-performance="true" strategy="afterInteractive" />;
}
