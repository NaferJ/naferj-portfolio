import Script from "next/script";

const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;

export function Analytics() {
  if (!umamiWebsiteId) {
    return null;
  }

  return <Script src="/u/script.js" data-website-id={umamiWebsiteId} data-performance="true" strategy="afterInteractive" />;
}
