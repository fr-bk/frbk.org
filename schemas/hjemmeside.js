import { ALL_FIELDS_GROUP } from "sanity";
import { sharingOptions } from "./editorial.js";
import { clubDescription } from "../src/lib/content.js";

export default {
  name: "hjemmeside",
  title: "Framside",
  type: "document",
  groups: [
    { ...ALL_FIELDS_GROUP, hidden: true },
    { name: "hero", title: "Innhald", default: true },
    { name: "sponsors", title: "Sponsorar" },
    { name: "seo", title: "Deling" },
  ],
  fields: [
    {
      name: "invitation",
      title: "Invitasjon på framsida",
      type: "string",
      group: "hero",
      placeholder: "Blir du med på trening?",
      description:
        "Lat feltet stå tomt for å bruke «Blir du med på trening?». Laga, kampane og nyheitene kjem automatisk.",
      validation: (Rule) =>
        Rule.max(32).error("Bruk høgst 32 teikn så overskrifta får plass på mobilen."),
    },
    {
      name: "membershipUrl",
      title: "Meld deg inn",
      type: "url",
      group: "hero",
      description: "Lat stå tomt for å bruke klubben si lenke til Min idrett.",
    },
    // Behald verdiane frå den gamle framsida utan å vise utgåtte felt i Studio.
    ...["heroTitle", "heroLead", "heroPosition", "newsSectionTitle", "matchesSectionTitle"].map(
      (name) => ({ name, type: "string", hidden: true }),
    ),
    {
      name: "heroImage",
      type: "image",
      hidden: true,
      options: { hotspot: true },
      fields: [{ name: "alt", type: "string" }],
    },
    {
      name: "heroActions",
      type: "array",
      hidden: true,
      of: [
        {
          type: "object",
          fields: ["label", "href", "variant"].map((name) => ({ name, type: "string" })),
        },
      ],
    },
    {
      name: "badges",
      type: "array",
      hidden: true,
      of: [{ type: "object", fields: ["title", "text"].map((name) => ({ name, type: "string" })) }],
    },
    {
      name: "sponsors",
      title: "Sponsorar",
      type: "array",
      description: "Logoane og lenkene kjem nedst på framsida.",
      group: "sponsors",
      of: [
        {
          type: "object",
          fields: [
            {
              name: "name",
              title: "Namn",
              type: "string",
              description: "Namnet blir lese opp for dei som ikkje ser logoen.",
              validation: (Rule) => Rule.required(),
            },
            { name: "url", title: "Nettadresse", type: "url" },
            {
              name: "logo",
              title: "Logo",
              type: "image",
              description: "Vel logoen til sponsoren.",
              options: { hotspot: false },
            },
          ],
          preview: {
            select: { title: "name", media: "logo" },
          },
        },
      ],
    },
    {
      name: "facebookUrl",
      title: "Facebook-lenke",
      type: "url",
      group: "hero",
      description: "Blir vist i menyen og nedst på sida.",
    },
    {
      name: "metaDescription",
      title: "Tekst ved deling",
      type: "text",
      rows: 2,
      group: "seo",
      description:
        "Kort tekst for Google og sosiale medium. Lat stå tomt for å bruke standardteksten om klubben.",
      placeholder: clubDescription,
      validation: (Rule) =>
        Rule.max(160).warning("Bruk helst høgst 160 teikn. Google kan korte ned teksten."),
    },
    {
      name: "ogImage",
      title: "Delingsbilete",
      type: "image",
      group: "seo",
      description:
        "Biletet som blir vist når nokon deler framsida. Lat stå tomt for å bruke standardbiletet av bana.",
      options: sharingOptions,
    },
  ],
  preview: {
    select: {
      title: "invitation",
      media: "ogImage",
    },
    prepare({ title, media }) {
      return {
        title: title || "Framside",
        media,
      };
    },
  },
};
