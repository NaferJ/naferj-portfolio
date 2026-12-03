import Image from "next/image";
import type { Project } from "@/data/projects";

export function ProjectIcon({
  project,
  size = 18,
  className = "rounded",
}: {
  readonly project: Project;
  readonly size?: number;
  readonly className?: string;
}) {
  if (!project.icon) return null;
  return (
    <Image
      src={project.icon}
      alt=""
      width={size}
      height={size}
      className={`shrink-0 object-contain ${className}`}
      style={{ backgroundColor: project.iconBackground }}
    />
  );
}
