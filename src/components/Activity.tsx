import { getLocale, getTranslations } from "next-intl/server";
import { HeatmapTips } from "@/components/HeatmapTips";
import { site } from "@/data/site";
import { getContributions } from "@/lib/github";

function monthLabel(date: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

// Month labels sit in a grid with the same column template as the heatmap,
// so each label aligns with the week column where its month starts. Labels
// are dropped when they would sit within a few columns of the previous one
// or run past the right edge of the graph.
const MIN_LABEL_GAP = 4;
const LABELS_KEPT_FROM_END = 5;

export async function Activity() {
  const t = await getTranslations("activity");
  const tA11y = await getTranslations("a11y");
  const locale = await getLocale();
  const data = await getContributions();

  if (!data) {
    return (
      <div className="rounded-xl border border-line bg-surface p-5">
        <p className="text-[14px] leading-6 text-muted">{t("fallback")}</p>
        <a
          href={site.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link mt-3 inline-block text-[13px] font-medium text-fg"
        >
          {t("profile")}
          <span className="sr-only"> {tA11y("opensInNewTab")}</span>
        </a>
      </div>
    );
  }

  const totalText = t("total", { count: data.total });
  const dateFormatter = new Intl.DateTimeFormat(locale === "es" ? "es-ES" : "en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
  const weekCount = data.weeks.length;
  const columns = `repeat(${weekCount}, minmax(0, 1fr))`;

  const monthLabels: { week: number; label: string }[] = [];
  let previousMonth = "";
  let lastLabelWeek = -MIN_LABEL_GAP;
  data.weeks.forEach((week, weekIndex) => {
    const firstDate = week.days[0]?.date;
    if (!firstDate) return;
    const month = firstDate.slice(0, 7);
    if (month === previousMonth) return;
    previousMonth = month;
    if (weekIndex - lastLabelWeek < MIN_LABEL_GAP) return;
    if (weekIndex > weekCount - LABELS_KEPT_FROM_END) return;
    monthLabels.push({ week: weekIndex, label: monthLabel(firstDate, locale) });
    lastLabelWeek = weekIndex;
  });

  return (
    <div>
      <p className="text-[13px] text-muted">
        {totalText}
        {" · "}
        <a
          href={site.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
        >
          {t("profile")}
          <span className="sr-only"> {tA11y("opensInNewTab")}</span>
        </a>
      </p>
      <div className="hm-scroll mt-5 pb-1">
        <div className="w-full min-w-[540px]">
          <div
            className="mb-1.5 grid h-3.5 grid-flow-col font-mono text-[10px] leading-none text-faint"
            style={{ gridTemplateColumns: columns, columnGap: "2px" }}
            aria-hidden="true"
          >
            {monthLabels.map((entry) => (
              <span key={entry.week} className="whitespace-nowrap" style={{ gridColumn: entry.week + 1 }}>
                {entry.label}
              </span>
            ))}
          </div>
          <div
            className="hm-grid"
            style={{ gridTemplateColumns: columns }}
            role="img"
            aria-label={totalText}
          >
            {data.weeks.flatMap((week) =>
              week.days.map((day) => {
                const dayDate = new Date(`${day.date}T00:00:00Z`);
                const tip = t("cell", {
                  count: day.count,
                  date: dateFormatter.format(dayDate),
                });
                return <span key={day.date} className={`hm-cell hm-${day.level}`} data-tip={tip} />;
              }),
            )}
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2 font-mono text-[10px] text-faint">
        <span>{t("less")}</span>
        <span className="flex gap-[3px]" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={`hm-cell hm-${level} size-[10px]`} />
          ))}
        </span>
        <span>{t("more")}</span>
      </div>
      <HeatmapTips />
    </div>
  );
}
