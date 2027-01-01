import { blockText, newsDate, safeHref } from "./content.js";
import { teamList } from "./teams.js";

// Ei postadresse kan stå på same linje som «Adresse» eller under ei eiga overskrift.
function postalAddress(blocks = []) {
  const lines = blocks.map(blockText).filter(Boolean);
  for (const [index, line] of lines.entries()) {
    const match = line.match(/^(?:post)?adresse\s*(?::\s*(.*))?$/i);
    if (match) {
      const next = lines[index + 1];
      return match[1] || (next && /\d/.test(next) ? next : "");
    }
  }
  return "";
}

// E-postutkast skal berre ha éin mottakar, utan ekstra felt frå innhaldet.
function recipient(value) {
  const email = value?.trim();
  return /^[^\s@?&#%,;:<>"]+@[^\s@?&#%,;:<>"]+\.[^\s@?&#%,;:<>"]+$/u.test(email) ? email : null;
}

function person(card) {
  return { ...card, email: recipient(card?.email) };
}

export function findDirectory({ pages, teams, news }, matches) {
  const bySlug = Object.fromEntries(pages.map((page) => [page.slug, page]));
  const club = bySlug["om-klubben"];
  const contact = bySlug.kontakt;
  const founded = club?.clubFacts?.find((fact) => /^stift/i.test(fact.label))?.value;
  return {
    contact: { ...person(contact?.contact), address: postalAddress(contact?.body ?? []) },
    board: (bySlug.styre?.boardMembers ?? []).map(person),
    teams: teamList(teams ?? []).map((team) => ({
      _key: team._key,
      teamName: team.teamName,
      heading: team.heading,
      number: team.number,
      group: team.group,
      age: team.age,
      maxAge: team.maxAge,
      training: team.training,
      description: team.description,
      coach: team.coach,
      contactPhone: team.contactPhone,
      email: recipient(team.contactEmail),
    })),
    matches: matches.map(({ tag, title, venue, weekday, date, start, time, place, opponent }) => ({
      tag,
      title,
      venue,
      weekday,
      date,
      start,
      time,
      place,
      opponent,
    })),
    club: founded
      ? "Fiksdal/Rekdal ballklubb vart stifta " + founded.replace(/\.$/, "") + "."
      : blockText(club?.lead),
    players: club?.players ?? [],
    fair: blockText(bySlug["fair-play"]?.lead),
    house: blockText(bySlug.utleie?.lead),
    documents: pages.flatMap((page) =>
      (page.documents ?? [])
        .map(({ title, url, year }) => ({ title, url: safeHref(url), year }))
        .filter((doc) => doc.title && doc.url),
    ),
    stories: news.map(({ title, publishedAt, slug }) => ({
      title,
      date: newsDate(publishedAt),
      url: "/nyheter/" + encodeURIComponent(slug) + "/",
    })),
    pages: pages.map(({ slug, navigationTitle, title }) => ({
      title: navigationTitle || title,
      url: "/" + encodeURIComponent(slug) + "/",
    })),
  };
}
