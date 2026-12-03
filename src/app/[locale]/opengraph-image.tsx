import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/data/site";
import { getSiteUrl } from "@/data/site";

export const revalidate = 86400;
export const alt = site.name;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const messages = (await import(`../../../messages/${locale}.json`)).default as {
    hero: { role: string };
  };
  const [sky, interRegular, interMedium, interBold] = await Promise.all([
    readFile(join(process.cwd(), "public/hero/sky.jpg")),
    readFile(join(process.cwd(), "src/assets/fonts/Inter-Regular.ttf")),
    readFile(join(process.cwd(), "src/assets/fonts/Inter-Medium.ttf")),
    readFile(join(process.cwd(), "src/assets/fonts/Inter-Bold.ttf")),
  ]);
  const skySrc = `data:image/jpeg;base64,${sky.toString("base64")}`;
  const siteUrl = getSiteUrl();
  const domain = siteUrl ? siteUrl.host : "naferj.com";

  return new ImageResponse(
    <div
      style={{
        display: "flex",
        position: "relative",
        width: "100%",
        height: "100%",
        background: "#09080d",
        fontFamily: "Inter",
      }}
    >
      <div style={{ display: "flex", position: "absolute", top: 0, right: 0, bottom: 0, left: "30%" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders through satori, which only supports plain img elements */}
        <img
          src={skySrc}
          alt=""
          width={1200}
          height={630}
          style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "62% 32%" }}
        />
      </div>
      <div
        style={{
          display: "flex",
          position: "absolute",
          top: 0,
          right: 0,
          bottom: 0,
          left: 0,
          backgroundImage:
            "linear-gradient(90deg, #09080d 0%, #09080d 36%, rgba(9,8,13,0.75) 44%, rgba(9,8,13,0.3) 54%, rgba(9,8,13,0.08) 63%, rgba(9,8,13,0) 72%)",
        }}
      />
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          position: "relative",
          height: "100%",
          width: "50%",
          padding: "0 40px 0 84px",
        }}
      >
        <div style={{ display: "flex", fontSize: 92, fontWeight: 700, letterSpacing: -4, lineHeight: 1, color: "#f3eff8" }}>
          {site.name}
        </div>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 500, color: "#c4b5fd", marginTop: 22 }}>
          {messages.hero.role}
        </div>
        <div style={{ display: "flex", fontSize: 24, fontWeight: 400, color: "#8b8499", marginTop: 14 }}>
          {domain}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Inter", data: interRegular, weight: 400, style: "normal" },
        { name: "Inter", data: interMedium, weight: 500, style: "normal" },
        { name: "Inter", data: interBold, weight: 700, style: "normal" },
      ],
    },
  );
}
