import { BrandIcon } from "@/components/BrandIcon";

export type SocialIconName = "github" | "x" | "instagram" | "linkedin" | "kofi" | "mail";

export function SocialIcon({
  name,
  label,
  className = "size-4",
}: Readonly<{ name: SocialIconName; label?: string; className?: string }>) {
  return (
    <span aria-hidden="true" className={`social-icon social-${name} relative inline-flex shrink-0 ${className}`}>
      <BrandIcon name={name} className="social-mark size-full" />
      {label ? <span className="social-tip">{label}</span> : null}
    </span>
  );
}
