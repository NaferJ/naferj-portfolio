import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type LeaderRowProps = {
  label: ReactNode;
  right?: ReactNode;
  below?: ReactNode;
  href?: string;
  to?: string;
  external?: boolean;
  className?: string;
};

const rowClass =
  "group flex items-baseline gap-x-3 py-[7px] text-[15px] leading-6 outline-none transition-colors";

export function LeaderRow({ label, right, below, href, to, external = false, className }: LeaderRowProps) {
  const t = useTranslations("a11y");

  const body = (
    <>
      <span className="min-w-0 text-fg">{label}</span>
      <span aria-hidden="true" className="leader" />
      {right ? (
        <span className="flex min-w-0 items-baseline gap-3 text-[13px] text-muted">{right}</span>
      ) : null}
    </>
  );

  const suffix = external ? (
    <span className="sr-only"> {t("opensInNewTab")}</span>
  ) : null;

  let row: ReactNode;
  if (href) {
    row = (
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${rowClass} ${className ?? ""}`}>
        {body}
        {suffix}
      </a>
    );
  } else if (to) {
    row = (
      <Link href={to} className={`${rowClass} ${className ?? ""}`}>
        {body}
      </Link>
    );
  } else {
    row = <div className={`${rowClass} ${className ?? ""}`}>{body}</div>;
  }

  return (
    <li className="-mx-2 rounded-lg px-2 transition-colors hover:bg-surface">
      {row}
      {below ? <div className="pb-3 pl-0 text-[14px] leading-6 text-muted">{below}</div> : null}
    </li>
  );
}
