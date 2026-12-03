import { useLocale } from "next-intl";
import { BrandIcon } from "@/components/BrandIcon";
import { LeaderRow } from "@/components/LeaderRow";
import { getAgentItems } from "@/data/ai-agents";

export function HowIWork() {
  const locale = useLocale();
  const items = getAgentItems(locale);

  return (
    <ul className="dim-list">
      {items.map((item) => {
        const label = (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 truncate">{item.name}</span>
            {item.href ? (
              <BrandIcon name="arrowUpRight" className="size-3 shrink-0 text-faint transition-colors group-hover:text-fg" />
            ) : null}
          </span>
        );
        return (
          <LeaderRow
            key={item.name}
            href={item.href}
            label={label}
            right={
              <span className={`pill ${item.statusKind === "live" ? "pill-live" : "pill-building"}`}>
                {item.status}
              </span>
            }
            below={item.description}
          />
        );
      })}
    </ul>
  );
}
