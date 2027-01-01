import { createElement } from "react";
import { defineConfig } from "sanity";
import { defineLocaleResourceBundle } from "sanity/i18n";
import Compose from "@sanity/icons/Compose";
import Documents from "@sanity/icons/Documents";
import Home from "@sanity/icons/Home";
import Users from "@sanity/icons/Users";
import Edit from "@sanity/icons/Edit";
import EyeOpen from "@sanity/icons/EyeOpen";
import Preview from "./studio/Preview.jsx";
import { nnNOLocale } from "@sanity/locale-nn-no";
import { structureTool } from "sanity/structure";
import { presentationTool } from "sanity/presentation";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./schemas/index.js";
import { presentationResolve } from "./src/lib/presentation.js";

const projectId = import.meta.env?.PUBLIC_SANITY_PROJECT_ID ?? "330w38cx";
const dataset = import.meta.env?.PUBLIC_SANITY_DATASET ?? "production";

function documentWithPreview(S) {
  return S.document().views([
    S.view.form().title("Rediger").icon(Edit),
    S.view.component(Preview).id("vis").title("Førehandsvising").icon(EyeOpen),
  ]);
}

export default defineConfig({
  projectId,
  dataset,
  title: "FRBK",
  icon: () =>
    createElement("img", {
      src: "/img/FRBK.svg",
      alt: "",
      style: { width: 20, height: 24, objectFit: "contain" },
    }),
  // Klubben publiserer éi sak om gongen frå dette Studioet.
  tasks: { enabled: false },
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  i18n: {
    bundles: [
      defineLocaleResourceBundle({
        locale: "nn-NO",
        namespace: "studio",
        resources: {
          "inputs.array.action.add-item": "Legg til",
          "inputs.image.actions-menu.crop-image-tooltip": "Endre utsnitt",
          "inputs.image.actions-menu.edit-details.aria-label": "Endre utsnitt",
          "inputs.image.hotspot-dialog.title": "Endre utsnitt",
          "inputs.imagetool.title": "Kva skal vere med på biletet?",
          "inputs.imagetool.description":
            "Dra i hjørna for å endre utsnittet. Flytt sirkelen over det viktigaste. Sjekk bileta nedanfor.",
          "inputs.portable-text.style.none": "Tekststil",
          "inputs.portable-text.style.h2": "Mellomtittel",
          "inputs.portable-text.style.h3": "Undertittel",
        },
      }),
      defineLocaleResourceBundle({
        locale: "nn-NO",
        namespace: "structure",
        resources: {
          "panes.document-header-title.new.text": "Nytt utkast",
          "browser-document-title.new-document": "Nytt utkast",
        },
      }),
    ],
  },
  plugins: [
    nnNOLocale(),
    structureTool({
      title: "Innhald",
      defaultDocumentNode: (S, { schemaType }) =>
        ["side", "nyhet", "hjemmeside"].includes(schemaType) ? documentWithPreview(S) : undefined,
      structure: (S, { getClient }) =>
        S.list()
          .title("Innhald")
          .menuItems([
            S.menuItem()
              .title("Skriv ei nyheit")
              .intent({ type: "create", params: { type: "nyhet" } })
              .showAsAction(true),
          ])
          .items([
            S.listItem()
              .title("Nyheiter")
              .icon(Compose)
              .child(
                S.documentTypeList("nyhet")
                  .title("Nyheiter")
                  .defaultOrdering([{ field: "publishedAt", direction: "desc" }]),
              ),
            S.listItem()
              .title("Lag og trening")
              .icon(Users)
              .child(async () => {
                // Opne det eksisterande sidedokumentet. Ikkje opprett ein ny kopi av laga.
                const client = getClient({ apiVersion: "2025-01-01" });
                const id = await client.fetch(
                  '*[_type == "side" && slug.current == "vare-lag"][0]._id',
                  {},
                  { perspective: "published" },
                );
                return id
                  ? documentWithPreview(S).schemaType("side").documentId(id)
                  : S.documentTypeList("side").title("Sider");
              }),
            S.listItem()
              .title("Framside")
              .icon(Home)
              .child(
                documentWithPreview(S).schemaType("hjemmeside").documentId("hjemmeside-singleton"),
              ),
            S.documentTypeListItem("side").title("Alle sider").icon(Documents),
          ]),
    }),
    ...(import.meta.env?.PUBLIC_SANITY_VISUAL_EDITING_ENABLED === "true"
      ? [
          presentationTool({
            title: "Visuell redigering",
            previewUrl: { initial: "/" },
            resolve: presentationResolve,
          }),
        ]
      : []),
    ...(import.meta.env?.DEV ? [visionTool()] : []),
  ],
  document: {
    newDocumentOptions: (options) =>
      options.filter(({ templateId }) => templateId !== "hjemmeside"),
    actions: (actions, { schemaType }) =>
      schemaType === "hjemmeside"
        ? actions.filter(({ action }) => !["delete", "duplicate", "unpublish"].includes(action))
        : actions,
  },
  schema: { types: schemaTypes },
});
