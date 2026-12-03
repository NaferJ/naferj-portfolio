import { useTranslations } from "next-intl";
import { technologies, type Technology } from "@/data/technologies";

const groups = ["design", "build", "style", "data", "ship", "ai"] as const;

export function ProjectToolkit({ stack }: { readonly stack: Technology[] }) {
  const t = useTranslations("toolkit");
  if (!stack.length) return null;

  return (
    <section className="my-6 border-y border-line py-4">
      <h3 className="section-label">{t("title")}</h3>
      <dl className="mt-3 space-y-2.5">
        {groups.map((group) => {
          const tools = stack.filter((name) => technologies[name].group === group);
          if (!tools.length) return null;
          return (
            <div key={group} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-5 text-sm">
              <dt className="text-muted">{t(group)}</dt>
              <dd>
                <ul className="flex flex-wrap justify-end gap-x-4 gap-y-2">
                  {tools.map((name) => {
                    const { icon, color } = technologies[name];
                    return (
                      <li key={name} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span aria-hidden="true" className="size-4 shrink-0" style={{
                          backgroundColor: color, mask: `url("/tech/${icon}.svg") center / contain no-repeat`,
                        }} />
                        {name}
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
