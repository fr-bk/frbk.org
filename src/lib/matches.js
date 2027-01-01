export const fixturesUrl =
  "https://www.fotball.no/fotballdata/klubb/hjem/?fiksId=1064&underside=kamper";
export const calendarUrl =
  "https://www.fotball.no/footballapi/Calendar/GetCalendarForClub?clubId=1064";

export const subscription = calendarUrl.replace("https:", "webcal:");
export const googleCalendar =
  "https://calendar.google.com/calendar/r?cid=" + encodeURIComponent(subscription);
export const calendarHint = "Abonner no, så kjem kampane automatisk i kalenderen din.";

const oslo = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Oslo",
  dateStyle: "short",
  timeStyle: "medium",
});
const weekday = new Intl.DateTimeFormat("nn-NO", { weekday: "long", timeZone: "UTC" });
const dayMonth = new Intl.DateTimeFormat("nn-NO", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const compact = new Intl.DateTimeFormat("nn-NO", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

// NFF sender både norske klokkeslett utan sone og tidspunkt med Z.
// Samanlikn på norsk veggklokke, uavhengig av tidssona på serveren.
export function localTime(value) {
  if (value instanceof Date) {
    return Number.isFinite(+value) ? oslo.format(value).replace(" ", "T") : null;
  }
  if (typeof value !== "string") return null;
  const iso = value.match(/^(\d{4}-\d\d-\d\dT\d\d:\d\d)(:\d\d)?(Z|[+-]\d\d:\d\d)?$/);
  if (!iso) return null;
  const local = iso[1] + (iso[2] || ":00");
  const check = new Date(local + "Z");
  if (!Number.isFinite(+check) || check.toISOString().slice(0, 19) !== local) return null;
  return iso[3] ? localTime(new Date(value)) : local;
}

const ourClub = /^(?:Fiksdal\s*\/\s*Rekdal|FiksRek)\b/i;
const youth = /\b([GJ]\d{1,2})\b/i;
const seven = /\bMenn\s+7er\b/i;

function describeMatch(title) {
  const clean = title
    .trim()
    .replace(/\s+[-–]\s*$/, "")
    .replace(/\s+/g, " ");
  const [home, away] = clean.split(/ [–-] /);
  if (!home || !away) return null;
  const atHome = ourClub.test(home);
  if (!atHome && !ourClub.test(away)) return null;
  const [team, other] = atHome ? [home, away] : [away, home];
  const grade = team.match(youth)?.[1].toUpperCase();
  const senior = seven.test(clean) || /^Fiksdal\/Rekdal$/i.test(team);
  const tag = grade || (senior ? "Senior 7-ar" : "FRBK");
  const opponent =
    other
      .replace(/\s+Menn\s+7er(?:\s+1)?$/i, "")
      .replace(/\s+[GJ]\d{1,2}\b/i, "")
      .replace(/\s+/g, " ")
      .trim() || other;

  const short = senior && !grade ? "Senior" : tag;
  const venue = atHome ? "Heime" : "Borte";
  const compact = short + " – " + opponent;
  // Ei lita tavle skal kunne lesast utan rulling eller avkorta klubbnamn.
  const fits = compact.length <= 15 && /^[a-z0-9æøå ./–-]+$/i.test(compact);
  return {
    tag,
    venue,
    opponent,
    atHome,
    fullTitle: home + " – " + away,
    title: atHome ? "FiksRek – " + opponent : opponent + " – FiksRek",
    board: fits ? compact : short + " " + venue,
    mobile: fits ? short + " mot " + opponent : short + " " + venue.toLowerCase(),
  };
}

export function schedule(events, now = new Date()) {
  const current = localTime(now);
  const upcoming = [];
  const seen = new Set();
  if (current && Array.isArray(events)) {
    for (const event of events) {
      if (
        typeof event?.title !== "string" ||
        event.cancelled ||
        /cancell?ed|avlyst|utsett|utsatt|strøket/i.test([event.status, event.title].join(" "))
      )
        continue;
      const start = localTime(event.start);
      if (!start || start <= current) continue;
      const match = describeMatch(event.title);
      if (!match) continue;
      const key = start + match.fullTitle;
      if (seen.has(key)) continue;
      seen.add(key);
      const day = start.slice(0, 10);
      const date = new Date(day + "T12:00:00Z");
      const name = weekday.format(date);
      const days = (Date.parse(day) - Date.parse(current.slice(0, 10))) / 86400000;
      upcoming.push({
        ...match,
        start,
        days,
        time: start.slice(11, 16),
        date: dayMonth.format(date),
        shortDate: compact.format(date),
        weekday: name[0].toUpperCase() + name.slice(1),
        place: typeof event.location === "string" ? event.location.trim() : "",
      });
    }
  }
  upcoming.sort((a, b) => a.start.localeCompare(b.start));
  return { upcoming, featured: upcoming[0]?.days <= 7 ? upcoming[0] : null };
}
