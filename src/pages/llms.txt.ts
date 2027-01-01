import type { APIRoute } from "astro";
import { sanityClient } from "sanity:client";
import { clubDescription, clubLines } from "../lib/content.js";
import { clubEmailQuery, teamsQuery } from "../lib/queries.js";
import { coachText } from "../lib/teams.js";

const published = (query: string) =>
  sanityClient.fetch(query, {}, { perspective: "published", stega: false });

export const GET: APIRoute = async () => {
  const [nyheter, sider, vareLag, clubEmail] = await Promise.all([
    published(
      `*[_type == "nyhet"] | order(publishedAt desc)[0...10] { title, slug, publishedAt, summary }`,
    ),
    published(
      `*[_type == "side" && coalesce(showInNavigation, true)] | order(coalesce(navigationOrder, 100) asc) {
        title, slug,
        slug.current == "om-klubben" => {
          clubFacts[]{ label, value },
          notablePlayers[]{ name, caps, clubs, description },
          milestones[] | order(year desc) { year, title, text }
        }
      }`,
    ),
    published(teamsQuery),
    published(clubEmailQuery),
  ]);

  const teams: {
    teamName?: string;
    season?: string;
    training?: string;
    description?: string;
    coach?: string;
  }[] = vareLag ?? [];
  const pages: { title?: string; slug?: { current?: string } }[] = Array.isArray(sider)
    ? sider
    : [];
  const news: {
    title?: string;
    slug?: { current?: string };
    publishedAt?: string;
    summary?: string;
  }[] = Array.isArray(nyheter) ? nyheter : [];

  const teamLines =
    teams.length > 0
      ? teams
          .map((t) => {
            const parts = [`- **${t.teamName}**` + (t.season ? ` (${t.season})` : "")];
            if (t.training) parts.push("  " + t.training);
            if (t.description) parts.push(`  ${t.description}`);
            if (t.coach) parts.push("  " + coachText(t.coach));
            return parts.join("\n");
          })
          .join("\n")
      : "- Ingen lag er registrerte denne sesongen.";

  const pageLines = pages
    .map((p) => `- [${p.title}](https://frbk.org/${p.slug?.current}/)`)
    .join("\n");

  const history = clubLines(pages.find((p) => p.slug?.current === "om-klubben"));
  const newsLines = news
    .map((n) => {
      const date = n.publishedAt
        ? new Date(n.publishedAt).toLocaleDateString("nn-NO", { timeZone: "Europe/Oslo" })
        : "";
      return `- [${n.title}](https://frbk.org/nyheter/${n.slug?.current}/) (${date})${n.summary ? `\n  ${n.summary}` : ""}`;
    })
    .join("\n");

  const body = `# Fiksdal/Rekdal ballklubb

> ${clubDescription}

## Sider

${pageLines}
- [Nyheiter](https://frbk.org/nyheter/)
- [Personvern](https://frbk.org/personvern/)

## Lag og trening

${teamLines}

## Kontakt

${clubEmail || "https://frbk.org/kontakt/"}

${history.length ? "## Om klubben\n\n- " + history.join("\n- ") + "\n\n" : ""}## Siste nytt

${newsLines}

## Optional

- [Nettstadskart](https://frbk.org/sitemap-index.xml)
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
