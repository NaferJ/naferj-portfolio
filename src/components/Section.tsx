import type { ReactNode } from "react";

type SectionProps = {
  label: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
};

export function Section({ label, children, className, action }: SectionProps) {
  return (
    <section data-reveal className={`mt-16 ${className ?? ""}`}>
      <div className="flex items-center justify-between gap-4">
        <h2 className="section-label">{label}</h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
