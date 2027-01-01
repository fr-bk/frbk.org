import test from "node:test";
import assert from "node:assert/strict";
import side from "../schemas/side.js";
import news, { newsSlug } from "../schemas/nyhet.js";
import { previewFields } from "../src/lib/studio.js";

test("faste nettadresser er låste i Studio, også når ein lagar eit utkast", () => {
  const { readOnly } = side.fields.find((field) => field.name === "slug");
  for (const id of ["side-kontakt", "c35457e8-bca8-42a2-92ce-63031fb2f7f8"]) {
    for (const prefix of ["", "drafts.", "versions.sesongstart."]) {
      assert.equal(readOnly({ document: { _id: prefix + id } }), true);
    }
  }
  // Ein kopi av ei fast side må kunne få ei ny adresse.
  assert.equal(readOnly({ document: { _id: "drafts.ny", slug: { current: "kontakt" } } }), false);
  assert.equal(readOnly({}), false);
});

test("postadressa kan redigerast sjølv om kontaktsida har kontaktkort", () => {
  const body = side.fields.find((field) => field.name === "body");
  const document = { slug: { current: "kontakt" }, contactCards: [{ name: "Kari" }] };
  const hidden = typeof body.hidden === "function" ? body.hidden({ document }) : body.hidden;
  assert.ok(!hidden);
});

test("nyheitsadresser toler norske teikn, skiljeteikn og lange titlar", () => {
  assert.equal(
    newsSlug("  Ærleg talt! Øving på Åsane – G/J 6–8  "),
    "aerleg-talt-oving-pa-asane-g-j-6-8",
  );
  assert.equal(newsSlug(" ⚽️ "), "");
  assert.equal(newsSlug("a".repeat(95) + " b"), "a".repeat(95));
  assert.equal(newsSlug("b".repeat(128)).length, 96);
});

test("Studio føreslår berre ei adresse dersom nyheita ikkje har ei frå før", () => {
  const patches = [];
  function leave(value, readOnly = false) {
    news.components
      .input({
        value,
        readOnly,
        renderDefault: () => null,
        onChange: (patch) => patches.push(patch),
      })
      .props.onBlur();
  }
  leave({ title: "Ny kamp!" });
  leave({ title: "Kampen er flytta", slug: { current: "ny-kamp" } });
  leave({ title: "Ferdig sak" }, true);
  leave({ title: "" });
  assert.equal(patches.length, 1);
  assert.equal(patches[0].type, "setIfMissing");
  assert.deepEqual(patches[0].path, ["slug"]);
  assert.deepEqual(patches[0].value, { _type: "slug", current: "ny-kamp" });
});

test("laglista viser treningstida eller seier kva som manglar", () => {
  const preview = side.fields.find((field) => field.name === "teams").of[0].preview;
  assert.equal(preview.select.subtitle, "training");
  assert.equal(
    preview.prepare({ title: "G12", subtitle: "Tysdag kl. 17" }).subtitle,
    "Tysdag kl. 17",
  );
  assert.match(preview.prepare({ title: "G12" }).subtitle, /manglar/);
});

test("førehandsvisinga viser utkastet utan å sende skjulte felt eller krevje ei adresse", () => {
  const photo = { asset: { _ref: "image-test" }, crop: { left: 0.3 }, hotspot: { x: 0.4 } };
  const preview = previewFields({
    _id: "drafts.123",
    _type: "nyhet",
    _rev: "123",
    title: "Nytt",
    heroImage: photo,
    body: [{ _type: "block" }],
    ogImage: {},
    extra: "ikkje vis",
  });
  assert.equal(preview.title, "Nytt");
  assert.deepEqual(preview.heroImageRef, photo);
  assert.deepEqual(preview.body, [{ _type: "block" }]);
  for (const key of ["_id", "_rev", "extra", "ogImage"]) assert.ok(!(key in preview));
  assert.equal(previewFields({ _type: "ukjend" }), null);
  assert.equal(previewFields(null), null);
  assert.deepEqual(
    previewFields({
      _type: "hjemmeside",
      heroLead: "gamal",
      sponsors: [{ name: "A", logo: photo }],
    }).sponsors,
    [{ name: "A", logoRef: photo }],
  );
});

test("førehandsvisinga brukar same lagbilete og årstalsrekkjefølgje som nettsida", () => {
  const team = { teamName: "G12", training: "Måndag kl. 18", photo: { asset: { _ref: "test" } } };
  const milestones = [{ year: 1979 }, { year: 2019 }];
  const preview = previewFields({
    _type: "side",
    slug: { current: "vare-lag" },
    teams: [team],
    milestones,
  });
  assert.equal(preview.slug, "vare-lag");
  assert.equal(preview.teams[0].training, team.training);
  assert.deepEqual(preview.teams[0].photoRef, team.photo);
  assert.deepEqual(
    preview.milestones.map(({ year }) => year),
    [2019, 1979],
  );
  assert.equal(milestones[0].year, 1979);
});
