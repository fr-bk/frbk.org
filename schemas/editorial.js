import { defineArrayMember, defineField } from "sanity";
import { safeHref } from "../src/lib/content.js";

// Same utsnitt som i Photo, nyheitslista og delingskorta på nettsida.
export const sharingCrop = { title: "Deling", aspectRatio: 1200 / 630 };
export const sharingOptions = { hotspot: { previews: [sharingCrop] } };

export const imageOptions = {
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      title: "Kva viser biletet?",
      type: "string",
      description: "Ei kort skildring for dei som ikkje kan sjå biletet.",
      validation: (Rule) => Rule.required().warning("Hugs å skildre biletet."),
    }),
    defineField({
      name: "caption",
      type: "string",
      title: "Bilettekst (valfri)",
      description: "Ei kort linje under biletet. Ta gjerne med kven som har teke det.",
    }),
  ],
};

export const body = defineField({
  name: "body",
  title: "Innhald",
  type: "array",
  description: "Bruk plussknappen for å leggje inn bilete eller ein knapp i teksten.",
  group: "content",
  of: [
    defineArrayMember({
      type: "block",
      styles: [
        { title: "Vanleg tekst", value: "normal" },
        { title: "Mellomtittel", value: "h2" },
        { title: "Undertittel", value: "h3" },
        { title: "Sitat", value: "blockquote" },
      ],
      lists: [
        { title: "Punktliste", value: "bullet" },
        { title: "Nummerert liste", value: "number" },
      ],
      marks: {
        decorators: [
          { title: "Feit skrift", value: "strong" },
          { title: "Kursiv", value: "em" },
        ],
      },
    }),
    defineArrayMember({ ...imageOptions, title: "Bilete" }),
    defineArrayMember({
      type: "object",
      name: "cta",
      title: "Knapp med lenke",
      fields: [
        defineField({
          name: "label",
          title: "Knappetekst",
          type: "string",
          validation: (Rule) => Rule.required(),
        }),
        defineField({
          name: "href",
          title: "Lenke",
          type: "string",
          description: "Til dømes /kontakt/ eller https://www.fotball.no/",
          validation: (Rule) =>
            Rule.required().custom((value) =>
              !value || safeHref(value)
                ? true
                : "Bruk ei full nettadresse eller ei lenke som startar med / eller #.",
            ),
        }),
        defineField({
          name: "variant",
          title: "Stil",
          type: "string",
          options: {
            list: [
              { title: "Fylt", value: "primary" },
              { title: "Omriss", value: "secondary" },
            ],
            layout: "radio",
            direction: "horizontal",
          },
          initialValue: "primary",
        }),
      ],
      preview: { select: { title: "label", subtitle: "href" } },
    }),
  ],
});
