import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, parse } from "groq-js";
import { pageBody, clubLines } from "../src/lib/content.js";
import { findDirectory } from "../src/lib/directory.js";
import { findAnswer } from "../src/lib/find.js";
import { draftLetter } from "../src/lib/letter.js";
import { schedule, calendarUrl, subscription, googleCalendar } from "../src/lib/matches.js";
import { directoryQuery, homepageQuery } from "../src/lib/queries.js";

const block = (...parts) => ({ _type: "block", children: parts.map((text) => ({ text })) });
const contact = {
  name: "Kari",
  role: "Klubbleiar",
  email: "klubb2@example.org",
  phone: "123 45 678",
};
const pages = [
  { slug: "kontakt", contact, body: [block("Postadresse"), block("Klubbvegen 2, 6394 Fiksdal")] },
  {
    slug: "styre",
    boardMembers: [
      { name: "Raymond", role: "Kasserar" },
      { name: "Inger", role: "Nestleiar" },
    ],
  },
  { slug: "utleie", lead: block("Her er det plass til 35.") },
  {
    slug: "dokumenter",
    documents: [
      { title: "Sportsplan", url: "/plan/" },
      { title: "Årsmelding 2027", url: "/2027/" },
      { title: "Ugyldig lenke", url: "javascript:void(0)" },
    ],
  },
];
const teams = [
  { teamName: "Senior 7-ar", description: "Vi spelar kvar fredag. For alle over 15 år." },
  { teamName: "G12", coach: "Ola og Ingrid" },
  { teamName: "G/J 6–8" },
  { teamName: "G10" },
];
const build = (teamData = teams) => findDirectory({ pages, teams: teamData, news: [] }, []);
const data = build();
const find = (q, source = data) => findAnswer(q, source);

test("søket brukar første kontaktkort og finn adressa både i tekst og under overskrift", () => {
  assert.equal(data.contact.email, contact.email);
  assert.equal(data.contact.address, "Klubbvegen 2, 6394 Fiksdal");
  const page = {
    slug: "kontakt",
    contact,
    contactCards: [contact],
    body: [
      { ...block("E-post: gammal@example.org"), _key: "k-epost" },
      { ...block("Telefon: 999 99 999"), _key: "k-tlf" },
      block("Adresse:", " Klubbvegen 7"),
    ],
  };
  assert.deepEqual(pageBody(page), [page.body[2]]);
  assert.deepEqual(pageBody({ ...page, contactCards: [] }), page.body);
  const newBlock = block("Telefon: Du kan ringje etter klokka 16.");
  assert.deepEqual(pageBody({ ...page, body: [newBlock] }), [newBlock]);
  const old = findDirectory({ pages: [page], news: [] }, []);
  assert.equal(old.contact.address, "Klubbvegen 7");
  assert.doesNotMatch(JSON.stringify(old), /gammal|999 99 999/);
});

test("søk etter alder skil mellom 7-åringar og 7-ar", () => {
  for (const text of [
    "7 år",
    "Kva lag passar for ein sjuåring?",
    "Dottera mi er sju",
    "J8",
    "Datteren min er 7 år",
    "6–8",
  ]) {
    assert.equal(find(text).team?.teamName, "G/J 6–8", text);
  }
  for (const text of ["7-ar", "7er", "sjuar", "senior", "fredag", "16 år"]) {
    assert.equal(find(text).team?.teamName, "Senior 7-ar", text);
  }
  assert.deepEqual(
    find("7").teams.map((t) => t.teamName),
    ["G/J 6–8", "Senior 7-ar"],
  );
  assert.equal(find("G7").team.teamName, "G/J 6–8");
  for (const q of ["15 år", "J12", "jenter 10 år", "gutar 9 år"])
    assert.equal(find(q).kind, "missing", q);
});

test("nye lag, endra aldersspenn og trenarar blir søkbare utan eiga liste", () => {
  const updated = build([
    {
      teamName: "J12",
      training: "Tysdag kl. 17",
      coach: "Grete",
      contactEmail: "jenter@example.org",
    },
    { teamName: "J/G 4-6" },
    { teamName: "Trimgruppa" },
    ...teams.filter((t) => t.teamName !== "G/J 6–8").reverse(),
  ]);
  assert.equal(find("Er det eit lag for ei jente på 12?", updated).team?.teamName, "J12");
  assert.equal(find("Kven trenar G12?", updated).team?.coach, "Ola og Ingrid");
  assert.equal(find("Grete", updated).team.training, "Tysdag kl. 17");
  assert.equal(find("tirsdag", updated).team?.teamName, "J12");
  assert.equal(find("femåringen", updated).team.teamName, "J/G 4-6");
  assert.equal(find("trimgruppa", updated).team.teamName, "Trimgruppa");
  assert.equal(find("12 år", updated).teams.length, 2);
  assert.equal(find("G7", updated).kind, "missing");
  assert.equal(find("G12", build([])).kind, "missing");
});

test("verken namn, dokument eller styreverv er avhengige av rekkjefølgja i Studio", () => {
  assert.equal(find("Kven er kasserer?").person.name, "Raymond");
  assert.equal(find("Raymond").kind, "person");
  assert.equal(find("Ray").kind, "ray");
  assert.equal(find("nestleder").person.name, "Inger");
  assert.equal(find("årsmeldinga").items[0].url, "/2027/");
  assert.equal(find("sportsplan").items[0].url, "/plan/");
  assert.equal(data.documents.length, 2);
  assert.equal(data.house, "Her er det plass til 35.");
  assert.equal(find("Kva kostar det å leige klubbhuset?").kind, "house");
  assert.equal(find("korleis kan eg melde meg inn?").kind, "member");
  assert.equal(find("treningsavgift").kind, "price");
  assert.equal(find("Kven kan eg ringje?").kind, "phone");
  assert.equal(find("ukjent søk").kind, "unknown");
});

test("klubbarkivet og søket brukar innhaldet i Sanity", () => {
  const side = {
    slug: "om-klubben",
    clubFacts: [{ label: "Stifta", value: "4. mai 1984" }],
    notablePlayers: [{ name: "Kari", caps: 34, description: "Vann junior-NM." }],
    players: ["Kari"],
    milestones: [{ year: 2017, title: "Kari", text: "Vart æresmedlem." }],
  };
  assert.match(clubLines(side).join("\n"), /Kari.*34 A-landskampar.*Vann junior-NM/);
  assert.match(clubLines(side).join("\n"), /2017.*Kari.*Vart æresmedlem/);
  const site = findDirectory(
    { pages: [side], news: [{ title: "Cupfinale", slug: "cupfinale" }] },
    [],
  );
  assert.match(site.club, /4\. mai 1984/);
  assert.equal(find("Kari", site).kind, "club");
  assert.equal(find("cupfinale", site).items[0].url, "/nyheter/cupfinale/");
});

test("stadnamn, trenarroller og heidersprisar gir rett type svar", () => {
  const source = { ...data, players: ["Kjetil Rekdal"] };
  for (const q of ["trening i Rekdal", "Når er det trening i Rekdal?"]) {
    assert.equal(find(q, source).kind, "teams", q);
  }
  assert.equal(find("G10 trening i Rekdal", source).team.teamName, "G10");
  for (const q of ["Kjetil Rekdal", "ærespris", "heidersprisen", "æresmedlem"]) {
    assert.equal(find(q, source).kind, "club", q);
  }
  assert.equal(find("medlemspris").kind, "price");
  assert.equal(find("bli trener").kind, "phone");
  assert.equal(find("Kan eg bli trenar?").kind, "phone");
  assert.equal(find("Kven er trenar for G12?").team.teamName, "G12");
});

test("bana og postadressa er to ulike stader", () => {
  for (const q of ["Kvar er banen?", "Kvar ligg bana?", "kunstgress", "Fiksdal kunstgras"]) {
    assert.deepEqual(find(q), { kind: "ground", checkPlace: false }, q);
  }
  for (const q of ["Rekdal stadion", "bana på Rekdal", "banen på Råket"]) {
    assert.deepEqual(find(q), { kind: "ground", checkPlace: true }, q);
  }
  assert.equal(find("Kva er postadressa?").kind, "phone");
});

test("søk på framsida og undersidene finn innhald som er skjult i menyen", async () => {
  const dataset = pages.map(({ slug, contact, ...page }) => ({
    ...page,
    _type: "side",
    _id: slug,
    slug: { current: slug },
    showInNavigation: false,
    contactCards: contact ? [contact] : [],
  }));
  for (const query of [homepageQuery, directoryQuery]) {
    const result = await evaluate(parse(query), { dataset });
    const directory = await result.get();
    assert.equal(directory.pages.find((p) => p.slug === "kontakt")?.showInNavigation, false);
    const site = findDirectory(directory, []);
    assert.equal(site.contact.email, contact.email);
    assert.equal(find("kasserar", site).person.name, "Raymond");
    assert.equal(find("sportsplan", site).items[0].url, "/plan/");
  }
});

test("kampsøk skil mellom vekedag, bane og motstandar", () => {
  const now = new Date("2027-01-03T20:00:00Z");
  const events = [
    { title: "FiksRek G12 - Molde G12", start: "2027-01-04T18:00", location: "Fiksdal kunstgress" },
    { title: "FiksRek G10 - Rival G10", start: "2027-01-06T17:00", location: "Fiksdal kunstgress" },
    { title: "Træff G12 - FiksRek G12", start: "2027-01-09T18:00", location: "Reknesbana" },
    { title: "Molde G10 - FiksRek G10", start: "2027-01-10T16:00", location: "Molde idrettspark" },
  ];
  const site = findDirectory({ pages, teams, news: [] }, schedule(events, now).upcoming);
  const answer = (q) => findAnswer(q, site, now);
  for (const q of ["kamp laurdag", "kamp på lørdag", "Spelar G12 på laurdag?"]) {
    assert.equal(answer(q).match?.place, "Reknesbana", q);
  }
  assert.equal(answer("Når spiller G10?").match?.weekday, "Onsdag");
  assert.equal(answer("Når spelar G10 neste gong?").match?.tag, "G10");
  assert.equal(answer("kamp i Molde").match?.place, "Molde idrettspark");
  assert.equal(answer("kamp mot Molde").match?.weekday, "Måndag");
  assert.equal(answer("kamp i Molde sundag").match?.tag, "G10");
  assert.equal(answer("kamp på Reknesbana").match?.tag, "G12");
  for (const q of ["kamp i Ålesund", "kamp fredag", "kamp G10 laurdag", "kamp i Molde måndag"]) {
    assert.equal(answer(q).match, undefined, q);
    assert.equal(answer(q).kind, "fixtures", q);
  }
});

test("kampsøk på dato finn rett kamp eller viser oversikta", () => {
  const now = new Date("2027-01-03T20:00:00Z");
  const events = [
    { title: "FiksRek G12 - Molde G12", start: "2027-01-04T18:00" },
    { title: "FiksRek G12 - Træff G12", start: "2027-01-10T15:00" },
    { title: "Molde G10 - FiksRek G10", start: "2027-01-10T16:00", location: "Molde idrettspark" },
  ];
  const site = findDirectory({ pages, teams, news: [] }, schedule(events, now).upcoming);
  const answer = (q) => findAnswer(q, site, now);
  for (const q of ["kamp 10. januar", "kamp 10 jan", "kamp 10.01.2027", "kamp 10/1"]) {
    assert.equal(answer(q).match?.opponent, "Træff", q);
  }
  assert.equal(answer("Kamp i Molde den 10. januar?").match?.tag, "G10");
  assert.equal(answer("Spelar G10 på sundag 10. januar?").match?.time, "16:00");
  assert.equal(answer("Er det kamp 4. januar?").match?.tag, "G12");
  for (const q of ["kamp 11. januar", "kamp G10 4. januar", "kamp 10. januar 2028", "kamp 31.02"]) {
    assert.equal(answer(q).kind, "fixtures", q);
  }
});

test("neste kamp brukar rett lag, norsk klokkeslett og avspark, også i ei open fane", () => {
  const now = new Date("2027-01-03T23:30:00Z");
  const events = [
    { title: "FiksRek G12 - Spelt", start: "2027-01-03T18:00:00" },
    { title: "FiksRek G12 - Avlyst", start: "2027-01-04T15:00:00" },
    { title: "FiksRek J12 - AaFK J12", start: "2027-01-04T16:00:00" },
    { title: "Træff G12 - FiksRek G12", start: "2027-01-04T17:00:00Z", location: "Reknesbana" },
    { title: "FiksRek G12 - Molde G12", start: "2027-01-05T17:00:00" },
  ];
  const site = findDirectory({ pages, teams, news: [] }, schedule(events, now).upcoming);
  const next = (q) => findAnswer(q, site, now).match;
  assert.equal(next("neste kamp?").tag, "J12");
  const game = next("Når er neste kamp for G12?");
  assert.equal(game.weekday, "Måndag");
  assert.equal(game.time, "18:00");
  assert.equal(game.place, "Reknesbana");
  assert.equal(next("heimekamp G12").title, "FiksRek – Molde");
  assert.equal(next("neste kamp G10"), undefined);
  assert.equal(findAnswer("neste kamp G10", site, now).empty, "Ingen kampar for G10");
  assert.equal(findAnswer("bortekamp J12", site, now).empty, "Ingen bortekampar for J12");
  assert.equal(find("kamp").empty, "Ingen kampar akkurat no");
  assert.equal(next("bortekamp J12"), undefined);
  assert.equal(
    findAnswer("kamp", site, new Date("2027-01-04T17:00:00Z")).match.title,
    "FiksRek – Molde",
  );
  assert.equal(find("kamp").match, undefined);
  assert.equal(new URL(googleCalendar).searchParams.get("cid"), subscription);
  assert.equal(subscription.replace("webcal:", "https:"), calendarUrl);
});

test("utkast går til laget eller klubben og brukar aldri gamle eller ugyldige adresser", () => {
  const email = "j14+lag@example.org";
  const site = build([
    { teamName: "J14", contactEmail: email },
    { teamName: "G9", contactEmail: "a@example.org?cc=andre@example.org" },
  ]);
  const trial = draftLetter(find("J14", site), site.contact);
  assert.equal(new URL(trial.link).pathname, email);
  assert.match(trial.text, /J14/);
  assert.equal(draftLetter(find("G9", site), site.contact).email, contact.email);
  assert.equal(draftLetter(find("G12"), {}), null);
});

test("utleigedato er valfri og må vere gyldig i norsk tid", () => {
  const now = new Date("2027-01-03T23:30:00Z");
  const mail = (day) => draftLetter({ topic: "house" }, contact, day, now);
  assert.ok(mail("").link.startsWith("mailto:klubb2@example.org?"));
  assert.equal(mail("2027-01-03"), null);
  assert.equal(mail("2027-02-29"), null);
  const draft = mail("2027-01-04");
  assert.match(draft.text, /4\. januar 2027/);
  assert.equal(new URL(draft.link).searchParams.get("body").replaceAll("\r", ""), draft.text);
});
