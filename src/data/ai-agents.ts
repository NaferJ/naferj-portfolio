export type AgentItem = {
  name: string;
  href?: string;
  description: string;
  status: string;
  statusKind: "live" | "building";
  sample?: boolean;
  preview?: { title?: string; description?: string; image?: string };
};

export const agentItemsEn: AgentItem[] = [
  {
    name: "Devin as dev agent",
    href: "https://devin.ai",
    description:
      "Devin Desktop is my IDE, paired with different models depending on the task — SWE-2 High, Claude Opus 5.5, GPT Sol.",
    status: "Live",
    statusKind: "live",
    preview: { title: "Devin", description: "The AI software engineer by Cognition.", image: "/previews/devin.png" },
  },
  {
    name: "Repo rules & agent config",
    description:
      "AGENTS.md and templates standardize how agents work across repos — commits, PRs, issues.",
    status: "Building",
    statusKind: "building",
  },
  {
    name: "Automated review gates",
    href: "https://github.com/NaferJ/luisardito-frontend/pull/16",
    description:
      "SonarCloud, GitGuardian, lint, and typecheck gate every PR before merge.",
    status: "Live",
    statusKind: "live",
    preview: { image: "/previews/pr-16.png" },
  },
];

export const agentItemsEs: AgentItem[] = [
  {
    name: "Devin como agente de desarrollo",
    href: "https://devin.ai",
    description:
      "Devin Desktop es mi IDE, emparejado con distintos modelos según la tarea: SWE-2 High, Claude Opus 5.5, GPT Sol.",
    status: "En uso",
    statusKind: "live",
    preview: { title: "Devin", description: "El ingeniero de software con IA de Cognition.", image: "/previews/devin.png" },
  },
  {
    name: "Reglas del repositorio y configuración del agente",
    description:
      "AGENTS.md y las plantillas estandarizan cómo trabajan los agentes entre repositorios: commits, PRs e issues.",
    status: "En construcción",
    statusKind: "building",
  },
  {
    name: "Controles de revisión automatizados",
    href: "https://github.com/NaferJ/luisardito-frontend/pull/16",
    description:
      "SonarCloud, GitGuardian, lint y typecheck controlan cada PR antes de fusionarlo.",
    status: "En uso",
    statusKind: "live",
    preview: { image: "/previews/pr-16.png" },
  },
];

export const agentItems = agentItemsEn;

export function getAgentItems(locale?: string): AgentItem[] {
  return locale === "es" ? agentItemsEs : agentItemsEn;
}
