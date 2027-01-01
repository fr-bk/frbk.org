import { ALL_FIELDS_GROUP } from "sanity";
import { body, imageOptions, sharingCrop, sharingOptions } from "./editorial.js";

const RESERVED_SLUGS = ["studio", "nyheter", "personvern"];

// Knyt låsen til dei faste dokumenta. Eit nytt utkast med same tittel
// må framleis kunne få ei anna adresse.
const fixedPages = new Set([
  "side-kontakt",
  "side-fair-play",
  "side-om-klubben",
  "side-styre",
  "side-dokumenter",
  "side-utleie",
  "c35457e8-bca8-42a2-92ce-63031fb2f7f8", // Våre lag
]);

function isFixedPage({ document }) {
  return fixedPages.has(document?._id?.split(".").at(-1));
}

export default {
  name: "side",
  title: "Side",
  type: "document",
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "content", title: "Innhald", default: true },
    { name: "hero", title: "Bilete" },
    {
      name: "archive",
      title: "Klubbarkiv",
      hidden: ({ document }) => document?.slug?.current !== "om-klubben",
    },
    { name: "navigation", title: "Meny" },
    { name: "settings", title: "Nettadresse", hidden: isFixedPage },
    { name: "seo", title: "Deling" },
  ],
  fields: [
    {
      name: "teams",
      title: "Lag",
      type: "array",
      group: "content",
      hidden: ({ document }) => document?.slug?.current !== "vare-lag",
      description: "Laga kjem både på framsida og på lagsida. Dei yngste kjem først.",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "teamName",
              title: "Lagnamn",
              description: "Til dømes G10, J12 eller G/J 6–8. Draktnummeret kjem automatisk.",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "training",
              type: "string",
              title: "Treningstid og stad",
              description:
                "Til dømes «Fredagar kl. 18 på kunstgrasbana». Lat feltet stå tomt om tida ikkje er klar.",
            },
            {
              name: "season",
              title: "Sesong",
              type: "string",
              description: "Til dømes 2026/2027",
            },
            {
              name: "description",
              title: "Kort om laget",
              type: "text",
              description:
                "Kven er laget for? Skriv tid og stad berre under «Treningstid og stad».",
              rows: 3,
            },
            {
              name: "coach",
              title: "Trenar",
              type: "string",
            },
            {
              name: "contactEmail",
              title: "Kontakt-e-post",
              type: "string",
              validation: (Rule) => Rule.email().error("Sjekk e-postadressa."),
            },
            {
              name: "contactPhone",
              title: "Kontakttelefon",
              type: "string",
            },
            {
              ...imageOptions,
              name: "photo",
              title: "Lagbilete",
              description: "Biletet blir vist på lagsida. Bruk berre bilete klubben kan publisere.",
            },
          ],
          preview: {
            select: {
              title: "teamName",
              subtitle: "training",
              media: "photo",
            },
            prepare({ title, subtitle, media }) {
              return {
                title,
                media,
                subtitle: subtitle || "Treningstid manglar",
              };
            },
          },
        },
      ],
    },
    {
      name: "title",
      title: "Tittel",
      type: "string",
      group: "content",
      validation: (Rule) => Rule.required(),
    },
    {
      name: "slug",
      title: "Nettadresse",
      type: "slug",
      description: "Trykk «Generer» når tittelen er klar. Behald adressa etter publisering.",
      readOnly: isFixedPage,
      group: "settings",
      options: { source: "title" },
      validation: (Rule) =>
        Rule.required().custom((slug) => {
          if (RESERVED_SLUGS.includes(slug?.current)) {
            return "Denne nettadressa er i bruk. Vel ei anna.";
          }
          return true;
        }),
    },
    {
      ...imageOptions,
      name: "heroImage",
      options: {
        hotspot: { previews: [{ title: "Øvst på sida", aspectRatio: 1200 / 765 }, sharingCrop] },
      },
      title: "Hovudbilete",
      description:
        "Vel eit bilete om det fortel noko om sida. Pass på at heile laget er med i utsnittet.",
      group: "hero",
    },
    {
      name: "showInNavigation",
      title: "Vis i hovudmenyen",
      type: "boolean",
      description: "Sida er framleis søkbar i «Finn svar» om du skjuler henne i menyen.",
      group: "navigation",
      initialValue: true,
    },
    {
      name: "navigationTitle",
      title: "Menytittel",
      type: "string",
      group: "navigation",
      hidden: ({ document }) => document?.showInNavigation === false,
      description: "Skriv ein kortare tittel til menyen om du vil. Elles brukar vi sidetittelen.",
    },
    {
      name: "navigationOrder",
      title: "Rekkjefølgje i menyen",
      type: "number",
      group: "navigation",
      hidden: ({ document }) => document?.showInNavigation === false,
      description: "Lågare tal kjem først under «Klubben».",
      initialValue: 100,
    },
    // Bileta brukar fokuspunktet i Sanity. Behald det gamle feltet for lagra sider.
    { name: "heroPosition", type: "string", hidden: true },
    {
      name: "contactCards",
      title: "Kontaktkort",
      type: "array",
      group: "content",
      hidden: ({ document }) => document?.slug?.current !== "kontakt",
      description:
        "Legg hovudkontakten først. «Finn svar» og personvernsida brukar e-postadressa her. Skriv postadressa under «Innhald».",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "name",
              title: "Namn",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "role",
              title: "Rolle",
              type: "string",
            },
            {
              name: "phone",
              title: "Telefon",
              type: "string",
            },
            {
              name: "email",
              title: "E-post",
              type: "string",
              validation: (Rule) => Rule.email().error("Sjekk e-postadressa."),
            },
            {
              name: "linkLabel",
              title: "Lenketekst",
              type: "string",
            },
            {
              name: "linkUrl",
              title: "Lenke",
              type: "url",
            },
          ],
          preview: {
            select: {
              title: "name",
              subtitle: "role",
            },
          },
        },
      ],
    },
    {
      name: "documents",
      title: "Dokumentliste",
      type: "array",
      group: "content",
      hidden: ({ document }) => !["dokumenter", "utleie"].includes(document?.slug?.current),
      description: "Skriv tittelen utan årstal. Året kjem ved sida av tittelen.",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "title",
              title: "Tittel",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "year",
              title: "År",
              type: "number",
            },
            {
              name: "url",
              title: "Lenke",
              type: "url",
              validation: (Rule) => Rule.required(),
            },
          ],
          preview: {
            select: {
              title: "title",
              year: "year",
            },
            prepare({ title, year }) {
              return {
                title,
                subtitle: year ? `${year}` : "Utan årstal",
              };
            },
          },
        },
      ],
    },
    {
      name: "clubFacts",
      title: "Klubbfakta",
      type: "array",
      group: "content",
      hidden: ({ document }) => document?.slug?.current !== "om-klubben",
      description:
        "Korte opplysningar under lagbiletet. Skriv til dømes «Stifta» og «18. november 1979».",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "label",
              title: "Felt",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "value",
              title: "Verdi",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
          ],
          preview: {
            select: {
              title: "label",
              subtitle: "value",
            },
          },
        },
      ],
    },
    {
      name: "boardMembers",
      title: "Styret",
      type: "array",
      group: "content",
      hidden: ({ document }) => document?.slug?.current !== "styre",
      description: "Hugs å oppdatere lista etter årsmøtet.",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "name",
              title: "Namn",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "role",
              title: "Rolle",
              type: "string",
              description: "Til dømes leiar, kasserar eller styremedlem.",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "phone",
              title: "Telefon",
              type: "string",
            },
            {
              name: "email",
              title: "E-post",
              type: "string",
              validation: (Rule) => Rule.email().error("Sjekk e-postadressa."),
            },
          ],
          preview: {
            select: { title: "name", subtitle: "role" },
          },
        },
      ],
    },
    {
      name: "notablePlayers",
      title: "Spelarar frå klubben",
      type: "array",
      group: "archive",
      hidden: ({ document }) => document?.slug?.current !== "om-klubben",
      description: "Omtalane kjem i klubbarkivet på sida «Om klubben».",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "name",
              title: "Namn",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "photo",
              title: "Bilete",
              type: "image",
              options: { hotspot: { previews: [{ title: "Portrett", aspectRatio: 1 }] } },
              fields: [
                {
                  name: "alt",
                  title: "Kva viser biletet?",
                  type: "string",
                  validation: (Rule) => Rule.required().warning("Skriv kort kva biletet viser."),
                },
              ],
            },
            {
              name: "caps",
              title: "Landskampar",
              type: "number",
              description:
                "Kor mange A-landskampar har spelaren? Lat feltet stå tomt om du er usikker.",
            },
            {
              name: "clubs",
              title: "Klubbar",
              type: "string",
              description: "Til dømes «Hertha Berlin, Borussia Mönchengladbach».",
            },
            {
              name: "description",
              title: "Kort om spelaren",
              type: "text",
              rows: 3,
            },
          ],
          preview: {
            select: {
              title: "name",
              caps: "caps",
              media: "photo",
              clubs: "clubs",
            },
            prepare({ title, caps, clubs, media }) {
              const sub = [caps ? `${caps} A-kampar` : null, clubs].filter(Boolean).join(" · ");
              return { title, media, subtitle: sub || "Spelar" };
            },
          },
        },
      ],
    },
    {
      name: "milestones",
      title: "Merkedagar og utmerkingar",
      type: "array",
      group: "archive",
      hidden: ({ document }) => document?.slug?.current !== "om-klubben",
      description: "Legg inn viktige hendingar i klubbarkivet. Dei nyaste kjem først.",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "year",
              title: "År",
              type: "number",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "title",
              title: "Tittel",
              type: "string",
              validation: (Rule) => Rule.required(),
            },
            {
              name: "text",
              title: "Kort tekst",
              type: "text",
              rows: 2,
            },
          ],
          preview: {
            select: {
              title: "title",
              year: "year",
            },
            prepare({ title, year }) {
              return {
                title,
                subtitle: year ? `${year}` : "",
              };
            },
          },
        },
      ],
    },
    {
      ...body,
      description:
        "Vel «Mellomtittel» for å starte ein ny del. Legg inn bilete og knappar med plussknappen.",
    },
    {
      name: "metaDescription",
      title: "Tekst ved deling",
      type: "text",
      rows: 2,
      group: "seo",
      description:
        "Skriv ei setning eller to om sida. Teksten kan bli vist i Google og på sosiale medium.",
      validation: (Rule) =>
        Rule.max(160).warning("Bruk helst høgst 160 teikn. Google kan korte ned teksten."),
    },
    {
      name: "ogImage",
      title: "Delingsbilete",
      type: "image",
      group: "seo",
      description:
        "Vel eit eige bilete for deling. Lèt du feltet stå tomt, brukar vi hovudbiletet.",
      options: sharingOptions,
    },
  ],
  orderings: [
    {
      title: "Rekkjefølgje i menyen",
      name: "navigationOrderAsc",
      by: [{ field: "navigationOrder", direction: "asc" }],
    },
    {
      title: "Tittel",
      name: "titleAsc",
      by: [{ field: "title", direction: "asc" }],
    },
  ],
  preview: {
    select: {
      title: "title",
      navTitle: "navigationTitle",
      media: "heroImage",
      hidden: "showInNavigation",
    },
    prepare({ title, navTitle, media, hidden }) {
      return {
        title,
        media,
        subtitle:
          hidden === false
            ? "Skjult frå menyen"
            : navTitle && navTitle !== title
              ? "I menyen · " + navTitle
              : undefined,
      };
    },
  },
};
