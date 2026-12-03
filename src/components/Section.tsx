import type { ReactNode } from "react";

type SectionProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

export function Section({ label, children, className }: SectionProps) {
  return (
    <section className={`mt-16 ${className ?? ""}`}>
      <h2 className="section-label">{label}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
