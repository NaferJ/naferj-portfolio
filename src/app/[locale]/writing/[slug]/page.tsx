import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeaderRow } from "@/components/LeaderRow";
import { SiteShell } from "@/components/SiteShell";
import { Link } from "@/i18n/navigation";
import { formatDate, getPost, getPosts, readingMinutes, type ArticleBlock } from "@/data/writing";
import { getSiteUrl, site } from "@/data/site";
import { pageAlternates, twitterHandle } from "@/lib/seo";
import { routing } from "@/i18n/routing";

type Props = { readonly params: Promise<{ locale: string; slug: string }> };

function blockKey(block: ArticleBlock, index: number): string {
  if (block.type === "heading") return block.id;
  if (block.type === "list") return block.items.join("");
  return `${block.text.slice(0, 24)}-${index}`;
}

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    getPosts(locale).map((post) => ({ locale, slug: post.slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPost(slug, locale);
  if (!post) return {};
  const siteUrl = getSiteUrl();
  const handle = twitterHandle();
  const indexable = site.indexable && !post.sample;
  return {
    title: post.title,
    description: post.description,
    alternates: pageAlternates(locale, `/writing/${post.slug}`),
    robots: { index: indexable, follow: indexable },
    openGraph: {
      title: post.title,
      description: post.description,
      url: siteUrl ? new URL(`/${locale}/writing/${post.slug}`, siteUrl).href : undefined,
      images: post.cover
        ? [{ url: post.cover.src, width: post.cover.width, height: post.cover.height, alt: post.cover.alt }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      site: handle ? `@${handle}` : undefined,
      creator: handle ? `@${handle}` : undefined,
      title: post.title,
      description: post.description,
      images: post.cover ? [post.cover.src] : undefined,
    },
  };
}

export default async function WritingPostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = getPost(slug, locale);
  if (!post) notFound();

  const t = await getTranslations("article");
  const tA11y = await getTranslations("a11y");
  const morePosts = getPosts(locale).filter((p) => p.slug !== slug).slice(0, 3);

  return (
    <SiteShell sky="sub">
      <div className="pt-9 sm:pt-10">
        <Link href="/writing" className="text-link text-[13px] text-muted">
          &larr; {t("back")}
        </Link>

        <article className="mt-8" data-reveal>
          <h1 className="text-[28px] font-semibold tracking-tight text-fg sm:text-[32px]">{post.title}</h1>
          <p className="mt-3 font-mono text-[12px] tracking-wide text-faint">
            {formatDate(post.date, locale)} · {readingMinutes(post)} {t("minRead")}
            {post.sample ? " · Sample" : ""}
          </p>

          {post.sample ? (
            <p className="mt-6 rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-[13px] leading-6 text-muted">
              {t("sampleNotice")}
            </p>
          ) : null}

          {post.cover ? (
            <Image
              src={post.cover.src}
              alt={post.cover.alt}
              width={post.cover.width}
              height={post.cover.height}
              priority
              sizes="(min-width: 768px) 640px, 100vw"
              className="mt-8 aspect-[3/2] w-full rounded-xl border border-line object-cover object-[60%_45%]"
            />
          ) : null}

          <div className="article-body mt-9">
            {post.body.map((block, index) => {
              const key = blockKey(block, index);
              switch (block.type) {
                case "paragraph":
                  return <p key={key}>{block.text}</p>;
                case "heading":
                  return (
                    <h2 key={key} id={block.id}>
                      {block.text}
                      <a href={`#${block.id}`} className="anchor" aria-label={tA11y("sectionAnchor")}>
                        #
                      </a>
                    </h2>
                  );
                case "quote":
                  return <blockquote key={key}>{block.text}</blockquote>;
                case "list":
                  return (
                    <ul key={key}>
                      {block.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  );
                case "code":
                  return (
                    <figure key={key}>
                      <figcaption className="mb-2 font-mono text-[11px] text-faint">{block.language}</figcaption>
                      <pre>
                        <code>{block.text}</code>
                      </pre>
                    </figure>
                  );
                default:
                  return null;
              }
            })}
          </div>

          <p className="mt-14 text-[13px] text-faint">{t("thanksForReading")}</p>
        </article>

        {morePosts.length > 0 ? (
          <section className="mt-14" aria-labelledby="keep-reading" data-reveal>
            <h2 id="keep-reading" className="section-label">
              {t("keepReading")}
            </h2>
            <ul className="dim-list mt-4">
              {morePosts.map((p) => (
                <LeaderRow
                  key={p.slug}
                  to={`/writing/${p.slug}`}
                  label={<span className="block min-w-0 truncate">{p.title}</span>}
                  right={
                    <span className="font-mono text-[11px]">{formatDate(p.date, locale)}</span>
                  }
                />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </SiteShell>
  );
}
