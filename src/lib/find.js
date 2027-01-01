import { localTime } from "./matches.js";

// Samanlikn både «sjuåring» og «sju-aring» utan å endre teksten som blir vist.
function words(value = "") {
  return (value || "")
    .toLowerCase()
    .replaceAll("ø", "o")
    .replaceAll("æ", "ae")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .replaceAll("tirsdag", "tysdag")
    .replaceAll("lordag", "laurdag")
    .replaceAll("sondag", "sundag")
    .trim();
}

const numbers = {
  fem: 5,
  seks: 6,
  sju: 7,
  syv: 7,
  atte: 8,
  ni: 9,
  ti: 10,
  elleve: 11,
  tolv: 12,
  tretten: 13,
  fjorten: 14,
  femten: 15,
  seksten: 16,
  sytten: 17,
  atten: 18,
  nitten: 19,
};
const spelled = new RegExp("\\b(" + Object.keys(numbers).join("|") + ")(?: ?ar(?:ing\\w*)?)?\\b");

function ageGroup(text, raw) {
  // 7-ar er ei speleform. «7 år» er alderen til eit barn.
  if (/\b(?:senior\w*|vaks\w*|voks\w*|mosjonsfotball|lagterskel\w*)\b/.test(text))
    return { senior: true };
  if (/\b(?:7|sju|syv)-?(?:ar|er)(?:ane|en|fotball|lag|a|e)?\b/i.test(raw)) return { seven: true };
  const code = text.match(/\b(g ?j|j ?g|g|j) ?(\d{1,2})\b/);
  const group =
    code?.[1].replace(" ", "") ||
    (/\b(jent\w*|datt\w*|dott\w*|dotr\w*)\b/.test(text)
      ? "j"
      : /\b(gut\w*|son\w*|sonn\w*)\b/.test(text)
        ? "g"
        : null);
  const digits =
    text.match(/\b(\d{1,2}) ?ar(?:ing\w*)?\b/) ||
    text.match(/^(\d{1,2})$/) ||
    text.match(/\b(?:pa|er|barn|for|lag|jent\w*|gut\w*|son\w*|datt\w*|dott\w*) (\d{1,2})\b/);
  const age = code ? +code[2] : digits ? +digits[1] : numbers[text.match(spelled)?.[1]];
  return { age, group, ambiguous: /^(7|sju|syv)$/.test(text) };
}

function includesGroup(team, target) {
  const name = words(team.teamName);
  if (target.seven || target.senior) {
    return target.seven
      ? /\b(7|sju|syv) ?(ar|er)\b/.test(name) && !team.group
      : /\bsenior/.test(name);
  }
  if (target.ambiguous && includesGroup(team, { seven: true })) return true;
  if (!team.group) {
    // Til dømes «for alle over 15 år». Ikkje gjet grenser ut frå namnet på laget.
    const limit = team.description?.match(/\bover (\d{1,2}) år/i);
    return !target.group && limit && target.age > Number(limit[1]);
  }
  const allowed =
    !target.group ||
    team.group.toLowerCase().includes(target.group) ||
    (target.group.length > 1 && team.group.length > 1);
  return allowed && target.age >= team.age && target.age <= team.maxAge;
}

const weekdayPattern = /\b(?:pa )?((?:man|tys|ons|tors|fre|laur|sun)dag)(?:en|ar|ane|er)?\b/;

const months =
  "januar februar mars april mai juni juli august september oktober november desember".split(" ");
const monthNames = months.flatMap((name) => [name, name.slice(0, 3)]).join("|");
const datePattern = new RegExp(
  String.raw`\b(?:(?:den|på)\s+)?(\d{1,2})(?:[./](\d{1,2})|\.?\s*(${monthNames}|sept))\b(?:[./ ]+(\d{4})\b)?`,
  "i",
);

// Ta ut datoen før vi tolkar alder og stad. «10. januar» og «10/1» gir begge «01-10».
function gameDate(query) {
  const found = query.match(datePattern);
  if (!found) return { text: words(query) };
  const [phrase, day, number, name, year] = found;
  const month = number ?? months.findIndex((item) => item.startsWith(name.toLowerCase())) + 1;
  const date = [year, String(month).padStart(2, "0"), day.padStart(2, "0")].filter(Boolean).join("-");
  return { text: words(query.replace(phrase, " ")), date };
}

// «I Molde» gjeld bana, «mot Molde» gjeld motstandaren.
function mentions(value, term) {
  return !term || (" " + words(value) + " ").includes(" " + term + " ");
}

function gameAnswer(query, matches, now) {
  const { text, date } = gameDate(query);
  const target = ageGroup(text, query);
  const current = localTime(now);
  const side = /\b(heime|hjemme)/.test(text) ? "Heime" : /\bborte/.test(text) ? "Borte" : "";
  const day = text.match(weekdayPattern)?.[1];
  const rest = text
    .replace(weekdayPattern, "")
    .replace(/\b(?:for )?(?:[gj] ?\d{1,2}|senior\w*)\b/g, "")
    .replace(/ +/g, " ")
    .trim();
  const where = rest.match(/\b(?:i|pa) (.+?)(?= mot |$)/)?.[1];
  const against = rest.match(/\bmot (.+?)(?= (?:i|pa) |$)/)?.[1];
  const match = matches.find(({ tag, start, venue, weekday, place, opponent }) => {
    if (start <= current || (side && side !== venue)) return false;
    if (date && !start.slice(0, 10).endsWith(date)) return false;
    if (day && day !== words(weekday)) return false;
    if (!mentions(place, where) || !mentions(opponent, against)) return false;
    if (target.seven || target.senior) return /senior/i.test(tag);
    if (target.age == null && !target.group) return true;
    const grade = tag.match(/^([GJ])(\d+)$/i);
    return (
      grade &&
      (target.age == null || Number(grade[2]) === target.age) &&
      (!target.group || target.group.includes(grade[1].toLowerCase()))
    );
  });
  if (match) return { kind: "match", match };
  // Namnet på bana seier ikkje alltid kvar ho ligg.
  if ((date || day || where || against) && matches.some((item) => item.start > current))
    return { kind: "fixtures" };

  const team =
    target.senior || target.seven
      ? "seniorlaget"
      : target.age && target.group?.length === 1
        ? target.group.toUpperCase() + target.age
        : target.age
          ? target.age + "-åringar"
          : target.group === "j"
            ? "jenter"
            : target.group === "g"
              ? "gutar"
              : "";
  const empty = "Ingen " + side.toLowerCase() + "kampar" + (team ? " for " + team : " akkurat no");
  return { kind: "match", empty, filtered: Boolean(side || team) };
}

function selection(teams) {
  if (!teams.length) return { kind: "missing" };
  return teams.length === 1 ? { kind: "team", team: teams[0] } : { kind: "teams", teams };
}

function nameMatches(name, text) {
  const full = words(name);
  return (
    full &&
    (full === text ||
      full.split(" ").some((word) => word.length >= 4 && text.split(" ").includes(word)))
  );
}

export function findAnswer(query, data, now = new Date()) {
  const text = words(query);
  if (!text) return { kind: "home" };
  if (/^((hei |kven er |hvem er |kor er )?ray|rbk|rosenborg)$/.test(text)) return { kind: "ray" };
  if (/personvern|informasjonskaps|cookie/.test(text)) return { kind: "privacy" };
  if (/facebook|fjesbok|^fb$/.test(text)) return { kind: "facebook" };
  if (
    /klub+ ?h?u|hus(et)?\b|leig|utlei|lokale|leie\b|selskap|bursdag|konfirmasj|barnedap|langbord|^lei$/.test(
      text,
    )
  )
    return { kind: "house" };
  if (/fair ?play|mobb|rasis|diskrimin|trakasser|foreldrevett|^fair/.test(text))
    return { kind: "fair" };

  const playing = /\b(spelar|spiller) (?:[gj] ?\d|senior|de\b|dere\b)/.test(text);
  if (
    playing ||
    /\b(kamp|kalend|motstand|termin|resultat|avspark|heimekamp|hjemmekamp|bortekamp|fotball no|tabell)|^ka[ml]$/.test(
      text,
    )
  ) {
    return gameAnswer(query, data.matches, now);
  }
  if (
    /\b(?:kunstgr[ae]s|stadion|(?:fotball|heime|hjemme|gras|gress)?ban(?:a|e|en|er|ene)\b)/.test(
      text,
    )
  )
    return {
      kind: "ground",
      checkPlace: /\b(?:rekdal|raket)\b/.test(text) && !/kunstgr|fiksdal/.test(text),
    };
  if (/\b(?:aeres|heiders|heders)pris|aeresmedlem|utmerking/.test(text)) return { kind: "club" };
  if (/\bbli (?:fotball)?tren(?:ar|er)\b/.test(text)) return { kind: "phone" };
  if (/kontingent|pris|kost(ar|er|a)|avgift|betaling/.test(text)) return { kind: "price" };
  if (
    /medlem|meld.*inn|innmeld|min ?idrett|registrer|^mel$|^med$/.test(text) &&
    !/styre/.test(text)
  )
    return { kind: "member" };
  if (/dokument|^dok$/.test(text)) return { kind: "documents" };
  const topic = text.match(
    /arsmelding|arsmote|arsrapport|handbok|klubbhand|sportsplan|sportsleg|sportslig/,
  )?.[0];
  const docs = data.documents.filter((item) => {
    const name = words(item.title);
    if (topic?.startsWith("ars")) return /arsmelding|arsmote|arsrapport/.test(name);
    if (topic?.includes("hand")) return name.includes("handbok");
    if (topic?.startsWith("sport")) return name.includes("sportsplan");
    return text.length >= 4 && name.includes(text);
  });
  if (docs.length || topic)
    return { kind: "documents", items: docs.length ? docs : data.documents };
  if (/nyhe|nytt|sidelinja|^nyh$/.test(text)) return { kind: "news" };
  if (
    /histori|stift|starta klubben|startet klubben|om (klubben|oss)|^klubb(en)?$|arkiv|kvalitetsklubb|1979/.test(
      text,
    )
  )
    return { kind: "club" };

  const target = ageGroup(text, query);
  const exact = data.teams.filter(
    (team) =>
      words(team.teamName) === text ||
      (team.group && words(team.number) === text && text.includes(" ")),
  );
  if (exact.length) return selection(exact);
  if (target.age != null || target.senior || target.seven) {
    return selection(data.teams.filter((team) => includesGroup(team, target)));
  }
  const weekday = text.match(weekdayPattern)?.[1];
  // Rekdal er både eit stadnamn og eit etternamn i klubbarkivet.
  if (/\b(?:prove)?trening/.test(text) && (!weekday || /\bi /.test(text))) return { kind: "teams" };
  if (data.players.some((name) => nameMatches(name, text))) return { kind: "club" };
  const byName = data.teams.filter((team) => nameMatches(team.coach, text));
  if (byName.length) return selection(byName);

  const roleText = text.replace("kasserer", "kasserar").replace("leder", "leiar");
  const people = data.board.filter(
    (person) =>
      nameMatches(person.name, text) ||
      (person.role && (" " + roleText + " ").includes(" " + words(person.role) + " ")),
  );
  if (nameMatches(data.contact.name, text) || /klubble|styrele|^leiar$/.test(roleText))
    return { kind: "phone" };
  if (people.length === 1 && people[0].name !== data.contact.name)
    return { kind: "person", person: people[0] };
  if (people.length > 1 || /styret|styre\b|styremedlem|kasser|nestl|sekret/.test(text))
    return { kind: "board" };
  if (
    /telefon|mobil|tlf|epost|e post|adress[ae]|^adr|^kon(t|ta)?$|^tel|leiar|leder|kontakt|hjelp|ringje|ringe|^ring|mail|nummer|dugnad|frivill|bidra/.test(
      text,
    )
  )
    return { kind: "phone" };

  const term = weekday || text;
  if (term.length >= 4 && !/^(tren|lag|fotball|spel|spill|barn)/.test(term)) {
    const related = data.teams.filter((team) =>
      words([team.teamName, team.training, team.description].join(" ")).includes(term),
    );
    if (related.length) return selection(related);
  }
  if (
    /tren|prove|barn|nybegyn|begyn|lag|alder|ungdom|spelar|spiller|gutar|gutter|jente|\b(g|j|gj|fotball)\b|^tr$|^la$/.test(
      text,
    )
  )
    return { kind: "teams" };

  if (text.length >= 3) {
    const stories = data.stories.filter((story) => words(story.title).includes(text));
    if (stories.length) return { kind: "news", items: stories };
    const pages = data.pages.filter((page) => words(page.title).includes(text));
    if (pages.length) return { kind: "pages", items: pages };
  }
  if (
    /^(kva|hva|kor|hvor|hvem|kven|nar|kan|kan eg|kan jeg|eg|jeg|hei|eg vil|jeg vil)$/.test(text) ||
    text.length < 3
  )
    return { kind: "home" };
  return { kind: "unknown" };
}
