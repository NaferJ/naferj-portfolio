import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const umamiUpstream = process.env.UMAMI_UPSTREAM;

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  poweredByHeader: false,
  headers() {
    return [
      {
        source: "/:locale(en|es)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=21600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
  redirects() {
    return [
      {
        source: "/:locale(en|es)/experience",
        destination: "/:locale",
        permanent: true,
      },
    ];
  },
  rewrites() {
    if (!umamiWebsiteId) {
      return { beforeFiles: [] };
    }
    if (!umamiUpstream) {
      throw new Error("UMAMI_UPSTREAM must be set when NEXT_PUBLIC_UMAMI_WEBSITE_ID is set.");
    }
    return {
      beforeFiles: [
        {
          source: "/u/script.js",
          destination: new URL("/script.js", umamiUpstream).href,
        },
        {
          source: "/u/api/send",
          destination: new URL("/api/send", umamiUpstream).href,
        },
      ],
    };
  },
};

export default withNextIntl(nextConfig);
