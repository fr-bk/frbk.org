// La lag med frie namn behalde namnet sitt. Berre kjende alderskodar får langform.
function describe(name) {
  const code = name.match(/^(G|J|G\/J|J\/G)\s*(\d{1,2}(?:\s*[-–]\s*\d{1,2})?)$/i);
  if (!code)
    return {
      label: name,
      heading: name,
      short: name,
      number: name.match(/\b\d{1,2}\b/)?.[0] || "FR",
      age: Infinity,
    };
  const age = code[2].replace(/\s*[-–]\s*/, "–");
  const players = { G: "Gutar", J: "Jenter" }[code[1].toUpperCase()] || "Jenter og gutar";
  const label = players + " " + age + " år";
  return {
    age: parseInt(age, 10),
    maxAge: Number(age.split("–").at(-1)),
    group: code[1].toUpperCase(),
    label,
    heading: players.includes(" og ") ? label : label + " (" + code[1].toUpperCase() + age + ")",
    number: age,
    short: players.includes(" og ") ? age + " år" : label,
  };
}

/** @param {import("./types").Team[]} teams */
export function teamList(teams = []) {
  return teams
    .filter((team) => team?.teamName?.trim())
    .map((team) => ({
      ...team,
      ...describe(team.teamName.trim()),
    }))
    .sort((a, b) => a.age - b.age);
}

export function phoneHref(phone) {
  return "tel:" + phone.replace(/[^\d+]/g, "");
}

export function coachText(names) {
  return (/ og |,/.test(names) ? "Trenarar: " : "Trenar: ") + names;
}

// Del standardformuleringa frå Studio på to linjer. Anna fritekst står som han er.
export function trainingLines(value) {
  const text = value?.trim();
  if (!text) return null;
  const match = text.match(/^(.+\bkl\.?\s*\d{1,2}(?:[.:]\d{2})?) på (\S.*)$/i);
  if (!match) return { time: text, place: "" };
  const [, time, place] = match;
  return { time, place: place[0].toUpperCase() + place.slice(1) };
}

export function teamSummary(team) {
  return [team.teamName, team.season && "(" + team.season + ")", team.training, team.description]
    .filter(Boolean)
    .join(" — ");
}
