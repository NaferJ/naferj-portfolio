import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
const umamiUpstream = (process.env.UMAMI_UPSTREAM ?? "http://umami:3000").replace(/\/+$/, "");

const nextConfig: NextConfig = {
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
    return {
      beforeFiles: [
        {
          source: "/u/script.js",
          destination: `${umamiUpstream}/script.js`,
        },
        {
          source: "/u/api/send",
          destination: `${umamiUpstream}/api/send`,
        },
      ],
    };
  },
};

export default withNextIntl(nextConfig);
