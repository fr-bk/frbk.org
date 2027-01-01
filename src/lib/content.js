export const membershipUrl = "https://www.minidrett.no/medlemskap/26179";
export const clubDescription =
  "Fotball for barn, ungdom og vaksne i Fiksdal og Rekdal. Finn laget ditt, sjå når det er kamp og les nytt frå klubben.";

export function blockText(block) {
  if (block?._type !== "block") return "";
  return (block.children ?? [])
    .map((child) => child.text ?? "")
    .join("")
    .trim();
}

// Berre eit vanleg førsteavsnitt kan vere ingress. Behald lister, bilete,
// knappar og alle andre blokker i same rekkjefølgje som i Studio.
export function takeLead(blocks = []) {
  const [lead, ...rest] = blocks;
  if (lead?.style !== "normal" || lead.listItem || !blockText(lead)) {
    return { lead: null, rest: blocks };
  }
  return { lead, rest };
}

export function splitSections(blocks = []) {
  const opening = [];
  const sections = [];
  let current = opening;
  for (const block of blocks) {
    if (block.style === "h2" && blockText(block)) {
      current = [];
      sections.push({ heading: block, blocks: current });
    } else {
      current.push(block);
    }
  }
  return { opening, sections };
}

// Bruk dei same opplysningane i llms.txt som i klubbarkivet.
export function clubLines(side) {
  if (!side) return [];
  const lines = [];
  if (side.clubFacts?.length) {
    lines.push(...side.clubFacts.map((f) => `${f.label}: ${f.value}`));
  }
  for (const player of side.notablePlayers ?? []) {
    const caps = player.caps && player.caps + " A-landskampar";
    lines.push([player.name, caps, player.clubs, player.description].filter(Boolean).join(" – "));
  }
  for (const item of side.milestones ?? []) {
    lines.push([item.year, item.title, item.text].filter(Boolean).join(" – "));
  }
  return lines;
}

// Kontaktkort er kjelda for e-post og telefon. Den gamle teksten har også
// eigne linjer for desse, men inneheld i tillegg postadressa og annan tekst.
export function pageBody(page) {
  const blocks = page.body ?? [];
  if (page.slug !== "kontakt" || !page.contactCards?.length) return blocks;
  // Berre dei to opphavlege tekstlinjene. Nye avsnitt skal alltid synast.
  return blocks.filter((block) => {
    if (block._key === "k-epost") return !/^e-post\s*:[^\n]*$/i.test(blockText(block));
    if (block._key === "k-tlf") return !/^telefon\s*:[^\n]*$/i.test(blockText(block));
    return true;
  });
}

export function newsDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("nn-NO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Oslo",
  });
}

// Knappar og lenker som redaktørane legg inn i Studio.
export function safeHref(value) {
  if (typeof value !== "string") return null;
  const href = value.trim();
  return /^(?:https?:\/\/|mailto:|tel:|\/(?![\/\\])|#)/i.test(href) ? href : null;
}
