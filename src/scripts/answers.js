import { phoneHref } from "../lib/teams.js";
import {
  calendarHint,
  fixturesUrl,
  googleCalendar,
  localTime,
  subscription,
} from "../lib/matches.js";
import { draftLetter } from "../lib/letter.js";

function template(id) {
  return document.getElementById("find-" + id).content.cloneNode(true);
}

// Tekst frå Studio blir alltid sett inn som tekst. Berre ikon kjem frå HTML-malar.
function element(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children.filter(Boolean));
  return node;
}

function button(label, run, style = "action") {
  const node = element("button", style, label, style === "action" && template("arrow"));
  node.type = "button";
  node.addEventListener("click", run);
  return node;
}

function link(url, label, style = "minor") {
  if (!url) return null;
  const node = element("a", style, label, style.includes("action") && template("arrow"));
  node.href = url;
  return node;
}

const actions = (...items) => element("div", "actions", ...items);
const body = (text) => text && element("p", "body-text", text);
const detail = (text) => text && element("p", "detail", text);
const shirt = (team) => template("shirt-" + team._key);

function card(tag, title, ...children) {
  const heading = element("h2", "res-title", title);
  heading.tabIndex = -1;
  return element("div", "result", tag && element("p", "tag", tag), heading, ...children);
}

function links(title, items, more) {
  return card(
    null,
    title,
    element(
      "div",
      "links",
      ...items.map((item) =>
        element(
          "div",
          "",
          link(item.url, item.title, "inline-link"),
          item.date && element("small", "", item.date),
        ),
      ),
    ),
    more && actions(more),
  );
}

function profile(person, more) {
  return card(
    person.role,
    person.name || "Kontakt klubben",
    person.phone && link(phoneHref(person.phone), person.phone, "call"),
    person.email &&
      element("p", "mailwhere", link("mailto:" + person.email, person.email, "email")),
    person.address && detail("Postadresse · " + person.address),
    more,
  );
}

function fixture({ match, empty, filtered }) {
  return card(
    match ? match.tag + " · " + match.venue : "Kampar",
    match?.title || empty,
    match && body(match.weekday + " " + match.date + " kl. " + match.time),
    match && detail(match.place),
    !match && body(filtered ? "Kalenderen viser kampane til alle laga i klubben." : calendarHint),
    actions(link(googleCalendar, "Google Kalender"), link(subscription, "Apple Kalender")),
    actions(
      link(fixturesUrl, "Sjekk fotball.no", "action out"),
      link("/#kampar", "Sjå kampoversikta"),
    ),
  );
}

async function copyLetter(node, copy, status) {
  try {
    await navigator.clipboard.writeText(node.textContent);
    copy.textContent = "Kopiert ✓";
    status.textContent = "E-postteksten er kopiert.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    status.className = "detail";
    status.textContent = "Teksten er merkt. Vel Kopier på eininga di.";
  }
}

function letter(view, contact) {
  const draft = draftLetter(view, contact);
  const text = element("p", "mailtext", draft.text);
  const status = element("p", "sr");
  status.setAttribute("role", "status");
  const open = link(draft.link, "Opne e-post", "action out");
  const copy = button("Kopier tekst", () => copyLetter(text, copy, status), "minor");
  let date;
  if (view.topic === "house") {
    const input = element("input");
    input.type = "date";
    input.min = localTime(new Date()).slice(0, 10);
    date = element("label", "select-date", "Dato (valfritt)", input);
    input.addEventListener("input", () => {
      const updated = input.validity.valid && draftLetter(view, contact, input.value);
      copy.disabled = !updated;
      copy.textContent = "Kopier tekst";
      text.textContent = updated ? updated.text : draft.text;
      if (updated) {
        open.href = updated.link;
        open.removeAttribute("aria-disabled");
        status.className = "sr";
        status.textContent = "Utkastet er oppdatert.";
      } else {
        open.removeAttribute("href");
        open.setAttribute("aria-disabled", "true");
        status.className = "detail";
        status.textContent = "Vel ein dato frå og med i dag.";
      }
    });
  }
  return card(
    "Utkast til e-post",
    view.team?.email ? "Til " + view.team.heading : "Til klubben",
    date,
    text,
    detail(draft.email),
    actions(open, copy),
    status,
  );
}

export function renderAnswer(view, data, show) {
  const { contact, board, joinUrl, facebookUrl } = data;
  const go = (kind, label, style) => button(label, () => show({ kind }), style);
  const ask = (label, team) =>
    team?.email || contact.email
      ? button(label, () => show({ kind: "letter", topic: view.kind, team }))
      : link("/kontakt/", "Kontakt klubben", "action");
  const read = (url, label = "Les meir") =>
    actions(link(url, label, "action"), go("phone", "Kontakt klubben", "minor"));

  switch (view.kind) {
    case "home":
      return template("home");
    case "teams": {
      const teams = view.teams || data.teams;
      return element(
        "div",
        "rowmenu",
        ...teams.map((team) => {
          const row = button(
            element("span", "", team.heading),
            () => show({ kind: "team", team }),
            "qline",
          );
          row.prepend(shirt(team));
          row.append(template("arrow"));
          return row;
        }),
        element("div", "alt", go("missing", "Finn du ikkje laget ditt?", "minor")),
      );
    }
    case "team": {
      const t = view.team;
      const url =
        (document.getElementById("lag") ? "" : "/vare-lag/") + "#lag-" + encodeURIComponent(t._key);
      const result = card(
        "Lag og trening",
        t.heading,
        t.training && body(element("strong", "", t.training)),
        body(t.description),
        t.coach && detail("Trenar" + (/ og |,/.test(t.coach) ? "ar" : "") + ": " + t.coach),
        !t.training &&
          !/\b(klokka|kl\.? |\d{1,2}[:.]\d\d)/i.test(t.description) &&
          detail("Vi har ikkje lagt ut treningstida enno."),
        t.contactPhone && link(phoneHref(t.contactPhone), t.contactPhone),
        actions(ask("Spør om prøvetrening", t), link(url, "Sjå laget")),
      );
      result.prepend(shirt(t));
      return result;
    }
    case "missing":
      return card(
        null,
        "Usikker på kva lag som passar?",
        body("Ta kontakt, så hjelper vi deg å finne rett lag."),
        actions(ask("Spør klubben"), go("teams", "Sjå alle laga", "minor")),
      );
    case "match":
      return fixture(view);
    case "fixtures":
      return card(
        "Kampar",
        "Ingen treff på søket",
        actions(
          link(fixturesUrl, "Alle kampar på fotball.no", "action out"),
          link("/#kampar", "Sjå dei neste kampane"),
        ),
      );
    case "ground":
      if (view.checkPlace)
        return card(
          null,
          "Sjekk kvar de skal møtast",
          body("Vi brukar vanlegvis kunstgrasbana i Fiksdal."),
          actions(go("phone", "Spør klubben"), link("/#kampar", "Sjå kampane")),
        );
      return card(
        null,
        "Kunstgrasbana i Fiksdal",
        body("Fiksdalsvegen 27, 6394 Fiksdal"),
        actions(
          link(
            "https://www.fotball.no/fotballdata/anlegg/hjem/?fiksId=15452",
            "Kart på fotball.no",
            "action out",
          ),
          go("phone", "Spør klubben", "minor"),
        ),
      );
    case "house": {
      const result = card(
        "Utleige",
        "Leig klubbhuset",
        body(data.house),
        detail("Klubben kan svare på kva det kostar og om huset er ledig."),
        actions(ask("Spør om leige"), link("/utleie/", "Sjå klubbhuset")),
      );
      if (data.houseImage) {
        const image = element("img", "room");
        image.alt = "";
        image.src = data.houseImage;
        result.prepend(image);
      }
      return result;
    }
    case "phone":
      return profile(
        contact,
        actions(link("/kontakt/", "Sjå kontaktsida"), link(facebookUrl, "Facebook")),
      );
    case "member":
      return card(
        "Medlemskap",
        "Bli medlem",
        body("Du kan melde deg inn i Fiksdal/Rekdal ballklubb via Min idrett."),
        actions(
          link(joinUrl, "Meld deg inn", "action out"),
          go("phone", "Kontakt klubben", "minor"),
        ),
      );
    case "price":
      return card(
        "Medlemskap",
        "Kva kostar det?",
        body("Spør klubben om kontingent og treningsavgift."),
        actions(ask("Spør om prisen"), link(joinUrl, "Min idrett")),
      );
    case "letter":
      return letter(view, contact);
    case "board":
      return card(
        null,
        "Styret",
        element(
          "ul",
          "post-list",
          ...board.map((p) => element("li", "", [p.role, p.name].filter(Boolean).join(" · "))),
        ),
        read("/styre/", "Sjå styret"),
      );
    case "person":
      return profile(view.person, read("/styre/", "Sjå styret"));
    case "news":
      return links("Frå sidelinja", view.items || data.stories, link("/nyheter/", "Alle nyheiter"));
    case "documents":
      return links("Dokument", view.items || data.documents, link("/dokumenter/", "Alle dokument"));
    case "pages":
      return links("Sider", view.items);
    case "fair":
      return card(null, "Fair Play", body(data.fair), read("/fair-play/"));
    case "club":
      return card(null, "Om klubben", body(data.club), read("/om-klubben/"));
    case "ray":
      return card(
        "Ray",
        "Du fann meg!",
        body("Eg heiar framleis på Rosenborg. Berre ikkje sei det til dei i Molde."),
        actions(go("teams", "Sjå laga våre")),
      );
    case "facebook":
      return card(
        null,
        "Klubben på Facebook",
        actions(
          facebookUrl
            ? link(facebookUrl, "Opne Facebook", "action out")
            : go("phone", "Kontakt klubben"),
        ),
      );
    case "privacy":
      return card(
        null,
        "Personvern",
        body("Søket skjer i nettlesaren din. Vi lagrar ikkje det du skriv."),
        actions(link("/personvern/", "Personvern på nettsida", "action")),
      );
    default:
      return card(
        null,
        "Fann ikkje svar",
        body("Prøv til dømes «trening», «kamp» eller «klubbhuset»."),
        actions(go("phone", "Kontakt klubben"), go("home", "Vis snarvegane", "minor")),
      );
  }
}

export function backButton(goBack) {
  const back = button("Tilbake", goBack, "back");
  back.prepend(template("arrow"));
  return back;
}
