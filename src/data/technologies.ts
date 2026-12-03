// Local Simple Icons marks keep project toolkits independent of external services.
export const technologies = {
  TypeScript: { icon: "typescript", color: "#3986d1", group: "build" },
  React: { icon: "react", color: "#32bada", group: "build" },
  "Next.js": { icon: "nextdotjs", color: "currentColor", group: "build" },
  "Node.js": { icon: "nodedotjs", color: "#86af61", group: "build" },
  Express: { icon: "express", color: "currentColor", group: "build" },
  Vite: { icon: "vite", color: "#646cff", group: "build" },
  "Tailwind CSS": { icon: "tailwindcss", color: "#20b9cc", group: "style" },
  Motion: { icon: "motion", color: "#f2c94c", group: "style" },
  "Paper Shaders": { icon: "papershaders", color: "#8b7cf6", group: "design" },
  Prisma: { icon: "prisma", color: "currentColor", group: "data" },
  PostgreSQL: { icon: "postgresql", color: "#548bb4", group: "data" },
  MySQL: { icon: "mysql", color: "#4479a1", group: "data" },
  Sequelize: { icon: "sequelize", color: "#52b0e7", group: "data" },
  Redis: { icon: "redis", color: "#dc382d", group: "data" },
  Cloudinary: { icon: "cloudinary", color: "#3448c5", group: "data" },
  Neon: { icon: "neon", color: "#00bfa5", group: "data" },
  Sanity: { icon: "sanity", color: "#f03e2f", group: "data" },
  "Upstash Redis": { icon: "upstash", color: "#00c98d", group: "data" },
  Vercel: { icon: "vercel", color: "currentColor", group: "ship" },
  Docker: { icon: "docker", color: "#2496ed", group: "ship" },
  Netlify: { icon: "netlify", color: "#00c7b7", group: "ship" },
  Render: { icon: "render", color: "#46e3b7", group: "ship" },
  Devin: { icon: "devin", color: "#7c6aef", group: "ai" },
} as const;

export type Technology = keyof typeof technologies;
