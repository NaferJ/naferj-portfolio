import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

type LeaderRowProps = {
  readonly label: ReactNode;
  readonly right?: ReactNode;
  readonly below?: ReactNode;
  readonly href?: string;
  readonly to?: string;
  readonly preview?: boolean;
  readonly className?: string;
};

export function LeaderRow({ label, right, below, href, to, preview = false, className }: LeaderRowProps) {
  const t = useTranslations("a11y");
  const layout = below ? "grid grid-cols-[minmax(0,1fr)_auto] sm:flex" : "flex";
  const rowClass = `group ${layout} items-baseline gap-x-3 py-[7px] text-[15px] leading-6 transition-colors`;

  const body = (
    <>
      <span className="min-w-0 text-fg">{label}</span>
      <span aria-hidden="true" className={below ? "leader hidden sm:block" : "leader"} />
      {right ? (
        <span className="flex min-w-0 items-baseline gap-3 text-[13px] text-muted">{right}</span>
      ) : null}
    </>
  );

  const suffix = href ? (
    <span className="sr-only"> {t("opensInNewTab")}</span>
  ) : null;

  let row: ReactNode;
  if (href) {
    row = (
      <a data-preview={preview || undefined} href={href} target="_blank" rel="noopener noreferrer" className={`${rowClass} ${className ?? ""}`}>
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
