import test from "node:test";
import assert from "node:assert/strict";
import { schedule } from "../src/lib/matches.js";
import { matrix } from "../src/lib/scoreboard.js";
import { coachText, teamList, trainingLines } from "../src/lib/teams.js";
import { newsDate, safeHref, takeLead, splitSections } from "../src/lib/content.js";

const game = {
  title: "Fiksdal/Rekdal G12 BK - Træff G12 2 -",
  start: "2026-05-05T18:00:00",
  location: "Fiksdal kunstgress",
};
const now = new Date("2026-05-02T10:00:00Z");

test("tom terminliste gir verken tavle eller kampar", () => {
  assert.deepEqual(schedule([], now), { upcoming: [], featured: null });
  assert.deepEqual(schedule(null, now), schedule([], now));
});

test("tavla kjem sju kalenderdagar før kampen i norsk tid", () => {
  const before = schedule([game], new Date("2026-04-27T21:59:59Z"));
  assert.equal(before.featured, null);
  assert.equal(before.upcoming.length, 1);
  const { featured } = schedule([game], new Date("2026-04-27T22:00:00Z"));
  assert.equal(featured.days, 7);
  assert.equal(featured.board, "G12 – Træff 2");
  assert.equal(featured.mobile, "G12 mot Træff 2");
  assert.equal(featured.venue, "Heime");
  assert.equal(featured.time, "18:00");
  assert.equal(featured.date, "5. mai");
  assert.equal(featured.weekday, "Tysdag");
});

test("kampen fell bort ved avspark, uavhengig av tidssona på serveren", () => {
  for (const start of [
    "2026-05-05T18:00:00",
    "2026-05-05T16:00:00Z",
    "2026-05-05T18:00:00+02:00",
  ]) {
    const before = schedule([{ ...game, start }], new Date("2026-05-05T15:59:59Z"));
    assert.equal(before.featured.time, "18:00");
    const after = schedule([{ ...game, start }], new Date("2026-05-05T16:00:00Z"));
    assert.equal(after.upcoming.length, 0);
  }
});

test("vintertid og årsskifte blir rekna i Oslo", () => {
  const match = schedule(
    [{ ...game, start: "2026-12-31T23:30:00Z" }],
    new Date("2026-12-31T22:00:00Z"),
  ).featured;
  assert.equal(match.days, 1);
  assert.equal(match.time, "00:30");
  assert.equal(match.date, "1. januar");
  assert.equal(newsDate("2026-03-14T23:00:00Z"), "15. mars 2026");
});

test("fjerna kampar, duplikat og ugyldige datoar blir ikkje viste", () => {
  const invalid = [
    null,
    {},
    { ...game, start: "2026-02-30T10:00" },
    { ...game, start: "2026-05-06T25:00" },
    { ...game, title: "Trening" },
    { ...game, title: "Træff - Molde" },
    { ...game, title: "Fiksdal/Rekdal G12 BK - Molde G12 3 (avlyst)" },
    { ...game, title: "Fiksdal/Rekdal - Molde", status: "CANCELLED" },
    { ...game, title: "Fiksdal/Rekdal - Rival", cancelled: true },
    { ...game, start: "2026-04-27T14:00:00" },
  ];
  assert.equal(schedule([...invalid, game, game], now).upcoming.length, 1);
});

test("tidlegaste kamp blir vist, også ved to kampar same dag", () => {
  const senior = {
    ...game,
    title: "Molde Menn 7er 1 - Fiksdal/Rekdal -",
    start: "2026-05-05T19:00:00",
  };
  const { featured, upcoming } = schedule([senior, game], now);
  assert.equal(featured, upcoming[0]);
  assert.equal(upcoming.length, 2);
  assert.equal(upcoming[1].venue, "Borte");
  assert.equal(upcoming[1].tag, "Senior 7-ar");
  assert.equal(upcoming[1].title, "Molde – FiksRek");
  assert.equal(
    schedule([game, senior], new Date("2026-05-05T16:10:00Z")).featured.tag,
    "Senior 7-ar",
  );
});

test("lange namn står i lista og kort kampinfo står på tavla", () => {
  const { featured } = schedule(
    [{ ...game, title: "Eresfjord/Vistdal Menn 7er 1 - Fiksdal/Rekdal -" }],
    now,
  );
  assert.equal(featured.title, "Eresfjord/Vistdal – FiksRek");
  assert.equal(featured.board, "Senior Borte");
  const digits = matrix("ÆØÅ 5. mai 18:00");
  assert.match(digits.viewBox, /^0 0 \d+ 7$/);
  assert.match(digits.path, /^[M0-9. h]+$/);
});

test("laga får nummer og namn frå Sanity utan eiga liste for draktene", () => {
  const input = ["Senior 7-ar", "J12", "G10", "G/J 6-8", "Veteran"].map((teamName) => ({
    teamName,
  }));
  const teams = teamList(input);
  assert.deepEqual(
    teams.map((t) => t.number),
    ["6–8", "10", "12", "7", "FR"],
  );
  assert.equal(teams[0].label, "Jenter og gutar 6–8 år");
  assert.equal(teams[0].heading, teams[0].label);
  assert.equal(teams[1].heading, "Gutar 10 år (G10)");
  assert.equal(teams[2].label, "Jenter 12 år");
  assert.equal(teams[2].heading, "Jenter 12 år (J12)");
  assert.equal(teams.at(-1).label, "Veteran");
  assert.equal(teams.at(-1).heading, "Veteran");
  assert.equal(input[0].teamName, "Senior 7-ar");
});

test("lag med fleire trenarar får fleirtal", () => {
  assert.equal(coachText("Kari"), "Trenar: Kari");
  assert.equal(coachText("Kari og Pål"), "Trenarar: Kari og Pål");
  assert.equal(coachText("Kari, Pål"), "Trenarar: Kari, Pål");
});

test("treningstida får eiga linje når staden står etter klokkeslettet", () => {
  assert.deepEqual(trainingLines("Fredagar kl. 18 på kunstgrasbana i Fiksdal"), {
    time: "Fredagar kl. 18",
    place: "Kunstgrasbana i Fiksdal",
  });
  assert.deepEqual(trainingLines("Tysdag kl. 17.30 på Fiksdal stadion"), {
    time: "Tysdag kl. 17.30",
    place: "Fiksdal stadion",
  });
  for (const time of ["Måndagar kl. 18", "Vi trenar på ulike stader"]) {
    assert.deepEqual(trainingLines(time), { time, place: "" });
  }
  for (const empty of [undefined, null, "  "]) assert.equal(trainingLines(empty), null);
});

test("knappar tillèt vanlege nettadresser, telefon, e-post og lokale lenker", () => {
  for (const href of [
    "/kontakt/",
    "#lag",
    "https://frbk.org",
    "tel:12345",
    "mailto:klubb@example.org",
  ]) {
    assert.equal(safeHref(href), href);
  }
  for (const bad of ["javascript:void(0)", "//example.org", "/\\example.org", "", null]) {
    assert.equal(safeHref(bad), null);
  }
});

test("ingressen held på merking og lenker og deler aldri ei liste", () => {
  const lead = {
    _type: "block",
    style: "normal",
    children: [
      { text: "Hei ", marks: ["strong"] },
      { text: "laget", marks: ["lenke"] },
    ],
  };
  const photo = { _type: "image" };
  const bullet = { ...lead, listItem: "bullet" };
  assert.deepEqual(takeLead([lead, photo]), { lead, rest: [photo] });
  for (const blocks of [
    [],
    [photo, lead],
    [bullet, bullet],
    [{ ...lead, children: [] }],
    [{ ...lead, style: "h2" }],
  ]) {
    assert.deepEqual(takeLead(blocks), { lead: null, rest: blocks });
  }
});

test("mellomtitlar deler inn sida utan å miste tekst, bilete eller knappar", () => {
  const heading = (text) => ({ _type: "block", style: "h2", children: [{ text }] });
  const intro = { _type: "image" };
  const first = heading("Slik starta det");
  const sub = { ...heading("I 1979"), style: "h3" };
  const more = heading("Det første styret");
  const cta = { _type: "cta" };
  const blocks = [intro, first, sub, more, cta];
  const { opening, sections } = splitSections(blocks);
  assert.deepEqual(opening, [intro]);
  assert.deepEqual(sections, [
    { heading: first, blocks: [sub] },
    { heading: more, blocks: [cta] },
  ]);
  assert.deepEqual(splitSections([intro, cta]), { opening: [intro, cta], sections: [] });
});
