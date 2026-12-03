// Server-only GitHub access for the contribution heatmap.
// Fetches the public contributions page — the same rolling "last year"
// view a logged-out visitor sees. No token required; failures return null
// so the page can render a fallback instead of crashing.

const GITHUB_USERNAME = process.env.GITHUB_USERNAME ?? "NaferJ";

// Revalidate the contribution data every six hours.
const REVALIDATE_SECONDS = 60 * 60 * 6;

const DAY_MS = 86_400_000;

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export type ContributionDay = {
  date: string;
  count: number;
  level: ContributionLevel;
};

export type ContributionWeek = {
  days: ContributionDay[];
};

export type ContributionSummary = {
  login: string;
  total: number;
  year: number;
  from: string;
  to: string;
  weeks: ContributionWeek[];
};

const LEVEL_THRESHOLDS = [0, 1, 4, 8, 12] as const;

function levelFor(count: number): ContributionLevel {
  if (count >= LEVEL_THRESHOLDS[4]) return 4;
  if (count >= LEVEL_THRESHOLDS[3]) return 3;
  if (count >= LEVEL_THRESHOLDS[2]) return 2;
  if (count >= LEVEL_THRESHOLDS[1]) return 1;
  return 0;
}

// Matches a contribution graph cell and the adjacent tooltip, e.g.
// <td ... data-date="2026-09-10" ...></td><tool-tip ...>3 contributions on September 10th.</tool-tip>
const CELL_REGEX =
  /<td\b[^>]*data-date="([^"]+)"[^>]*>[\s\S]*?<\/td>\s*<tool-tip[^>]*>(?:No contributions|(\d+) contributions?) on[^<]*<\/tool-tip>/g;

const RANGE_REGEX =
  /data-from="(\d{4}-\d{2}-\d{2}) \d{2}:\d{2}:\d{2} UTC"\s+data-to="(\d{4}-\d{2}-\d{2}) \d{2}:\d{2}:\d{2} UTC"/;

async function fetchContributionHtml(): Promise<string | null> {
  let response: Response;
  try {
    response = await fetch(`https://github.com/users/${GITHUB_USERNAME}/contributions`, {
      headers: {
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return null;
  }

  if (!response.ok) return null;

  try {
    return await response.text();
  } catch {
    return null;
  }
}

function parseRange(html: string): { from: string; to: string } | null {
  const rangeMatch = RANGE_REGEX.exec(html);
  if (!rangeMatch) return null;
  return { from: rangeMatch[1], to: rangeMatch[2] };
}

function parseDailyCounts(html: string): { dailyCounts: Map<string, number>; total: number } | null {
  const dailyCounts = new Map<string, number>();
  let total = 0;

  CELL_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = CELL_REGEX.exec(html)) !== null) {
    const date = match[1];
    const count = match[2] ? Number.parseInt(match[2], 10) : 0;
    dailyCounts.set(date, count);
    total += count;
  }

  return dailyCounts.size === 0 ? null : { dailyCounts, total };
}

function buildWeeks(from: string, to: string, dailyCounts: Map<string, number>): ContributionWeek[] {
  const firstDay = new Date(`${from}T00:00:00.000Z`);
  const firstSunday = new Date(firstDay.getTime() - firstDay.getUTCDay() * DAY_MS);
  const endDate = new Date(`${to}T23:59:59.999Z`);

  const weeks: ContributionWeek[] = [];
  for (let weekIndex = 0; weekIndex < 53; weekIndex++) {
    const days: ContributionDay[] = [];
    for (let weekday = 0; weekday < 7; weekday++) {
      const date = new Date(firstSunday.getTime() + (weekIndex * 7 + weekday) * DAY_MS);
      if (date > endDate) break;
      const dateString = date.toISOString().slice(0, 10);
      const count = dailyCounts.get(dateString) ?? 0;
      days.push({ date: dateString, count, level: levelFor(count) });
    }
    if (days.length === 0) break;
    weeks.push({ days });
  }
  return weeks;
}

export async function getContributions(): Promise<ContributionSummary | null> {
  const html = await fetchContributionHtml();
  if (!html) return null;

  const range = parseRange(html);
  const parsedCounts = parseDailyCounts(html);
  if (!range || !parsedCounts) return null;

  const weeks = buildWeeks(range.from, range.to, parsedCounts.dailyCounts);
  if (weeks.length === 0) return null;

  return {
    login: GITHUB_USERNAME,
    total: parsedCounts.total,
    year: Number.parseInt(range.to.slice(0, 4), 10),
    from: range.from,
    to: range.to,
    weeks,
  };
}
