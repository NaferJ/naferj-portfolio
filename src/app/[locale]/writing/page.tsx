import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { LeaderRow } from "@/components/LeaderRow";
import { SiteShell } from "@/components/SiteShell";
import { formatDate, getPosts } from "@/data/writing";
import { pageAlternates } from "@/lib/seo";

export async function generateMetadata({ params }: { readonly params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations("writing");
  return {
    title: t("title"),
    description: t("description"),
    alternates: pageAlternates(locale, "/writing"),
  };
}

export default async function WritingPage({ params }: { readonly params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("writing");
  const posts = getPosts(locale);
  const years = [...new Set(posts.map((post) => post.date.slice(0, 4)))];

  return (
    <SiteShell sky="sub">
      <div className="pt-9 sm:pt-10">
        <header data-reveal>
          <h1 className="text-[26px] font-semibold tracking-tight text-fg">{t("title")}</h1>
          <p className="mt-2.5 max-w-[52ch] text-[15px] leading-7 text-muted">{t("description")}</p>
        </header>

        {posts.length === 0 ? (
          <p className="mt-12 text-[14px] text-muted">{t("empty")}</p>
        ) : (
          <div className="mt-12 space-y-12" data-reveal>
            {years.map((year) => (
              <section key={year}>
                <h2 className="font-mono text-[11px] tracking-[0.14em] text-faint uppercase">{year}</h2>
                <ul className="dim-list mt-4">
                  {posts
                    .filter((post) => post.date.startsWith(year))
                    .map((post) => (
                      <LeaderRow
                        key={post.slug}
                        to={`/writing/${post.slug}`}
                        label={<span className="block min-w-0 truncate">{post.title}</span>}
                        right={
                          <span className="font-mono text-[11px]">{formatDate(post.date, locale)}</span>
                        }
                      />
                    ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </SiteShell>
  );
}
