import { createElement } from "react";
import { ALL_FIELDS_GROUP, setIfMissing } from "sanity";
import { body, imageOptions, sharingCrop, sharingOptions } from "./editorial.js";

export function newsSlug(title = "") {
  return title
    .toLowerCase()
    .replaceAll("æ", "ae")
    .replaceAll("ø", "o")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 96)
    .replace(/-$/, "");
}

// Set adressa éin gong. Sanity beheld ho også om to redaktørar skriv samtidig.
function NewsInput(props) {
  function suggestSlug() {
    const { title, slug } = props.value ?? {};
    if (props.readOnly || slug || !title) return;
    const current = newsSlug(title);
    if (current) props.onChange(setIfMissing({ _type: "slug", current }, ["slug"]));
  }
  return createElement("div", { onBlur: suggestSlug }, props.renderDefault(props));
}

export default {
  name: "nyhet",
  title: "Nyheit",
  type: "document",
  components: { input: NewsInput },
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "content", title: "Innhald", default: true },
    { name: "seo", title: "Deling" },
  ],
  fields: [
    {
      name: "title",
      title: "Tittel",
      type: "string",
      group: "content",
      validation: (Rule) => Rule.required(),
    },
    {
      name: "summary",
      title: "Ingress",
      type: "text",
      description: "Skriv det viktigaste først. Éi eller to setningar er nok.",
      group: "content",
      rows: 3,
    },
    {
      ...imageOptions,
      name: "heroImage",
      options: {
        hotspot: {
          previews: [
            { title: "Nyheitslista", aspectRatio: 1440 / 780 },
            { title: "Arkiv", aspectRatio: 240 / 140 },
            sharingCrop,
          ],
        },
      },
      title: "Hovudbilete",
      group: "content",
      description:
        "Biletet kjem øvst i saka og i nyheitslista. Bruk berre bilete klubben har lov til å publisere.",
    },
    { ...body, title: "Sjølve saka" },
    {
      name: "publishedAt",
      title: "Dato for saka",
      type: "datetime",
      description: "Datoen avgjer rekkjefølgja i lista. «Publiser» legg ut saka med ein gong.",
      group: "content",
      initialValue: () => new Date().toISOString(),
      validation: (Rule) => Rule.required(),
    },
    {
      name: "slug",
      title: "Nettadresse",
      type: "slug",
      description: "Vi lagar adressa frå tittelen. Behald henne etter publisering.",
      group: "content",
      options: { source: "title", slugify: newsSlug },
      validation: (Rule) =>
        Rule.required().error("Skriv ein tittel og trykk «Generer» ved nettadressa."),
    },
    {
      name: "metaDescription",
      title: "Tekst ved deling",
      type: "text",
      rows: 2,
      group: "seo",
      description:
        "Kort tekst for Google og sosiale medium. Lèt du feltet stå tomt, brukar vi ingressen.",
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
      title: "Nyaste først",
      name: "publishedAtDesc",
      by: [{ field: "publishedAt", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "title", date: "publishedAt", media: "heroImage" },
    prepare({ title, date, media }) {
      return {
        title,
        subtitle: date
          ? new Date(date).toLocaleDateString("nn-NO", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
              timeZone: "Europe/Oslo",
            })
          : "Ingen dato",
        media,
      };
    },
  },
};
