import { useLocale, useTranslations } from "next-intl";
import { LeaderRow } from "@/components/LeaderRow";
import { Link } from "@/i18n/navigation";
import { formatDate, getPosts } from "@/data/writing";

export function WritingRows({ limit }: { readonly limit?: number }) {
  const t = useTranslations("writing");
  const locale = useLocale();
  const posts = getPosts(locale).slice(0, limit);

  if (posts.length === 0) {
    return <p className="text-[14px] text-muted">{t("empty")}</p>;
  }

  return (
    <>
      <ul className="dim-list">
        {posts.map((post) => (
          <LeaderRow
            key={post.slug}
            to={`/writing/${post.slug}`}
            label={<span className="block min-w-0 truncate">{post.title}</span>}
            right={<span className="font-mono text-[11px]">{formatDate(post.date, locale)}</span>}
          />
        ))}
      </ul>
      <p className="mt-4">
        <Link href="/writing" className="text-link text-[13px] text-muted">
          {t("allWriting")}
        </Link>
      </p>
    </>
  );
}
