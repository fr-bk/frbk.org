import { localTime } from "./matches.js";

function dateLabel(day, now) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || day < localTime(now).slice(0, 10)) return null;
  const date = new Date(day + "T12:00:00Z");
  if (!Number.isFinite(+date) || !date.toISOString().startsWith(day)) return null;
  return date.toLocaleDateString("nn-NO", { dateStyle: "long", timeZone: "Europe/Oslo" });
}

export function draftLetter({ topic, team }, contact, day = "", now = new Date()) {
  const email = team?.email || contact.email;
  const date = day ? dateLabel(day, now) : "";
  if (date === null || !email) return null;
  let subject = "Lag og trening";
  let body = "Kan de hjelpe oss å finne rett lag? Når og kvar er det trening?";
  if (team) {
    subject = "Prøvetrening – " + team.heading;
    body = "Kan eg bli med på ei prøvetrening med " + team.teamName + "? Når og kvar møtest de?";
  } else if (topic === "price") {
    subject = "Medlemskap";
    body = "Kva kostar det å vere med i klubben? Eg lurer på både kontingenten og treningsavgifta.";
  } else if (topic === "house") {
    subject = "Leige av klubbhuset" + (date ? " – " + date : "");
    body =
      (date ? "Er klubbhuset ledig " + date + "?" : "Eg vil gjerne leige klubbhuset.") +
      " Kva kostar det, og kva er reglane?";
  }
  const text = "Hei!\n\n" + body;
  const link =
    "mailto:" +
    email +
    "?subject=" +
    encodeURIComponent(subject.replace(/[\r\n]/g, " ")) +
    "&body=" +
    encodeURIComponent(text.replaceAll("\n", "\r\n"));
  return { email, text, link };
}
