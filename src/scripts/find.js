import { findAnswer } from "../lib/find.js";
import { renderAnswer, backButton } from "./answers.js";

const byId = (id) => document.getElementById(id);
const toggle = byId("find-toggle");
const panel = byId("find");
const drawer = byId("find-drawer");
const question = byId("ask");
const clear = byId("clear-search");
const output = byId("answers");
const announce = byId("announce");
const menu = byId("navToggle");
const lettering = document.querySelector(".poster .lettering");
const poster = lettering?.parentElement;
const touch = matchMedia("(pointer: coarse)");
const mobile = matchMedia("(max-width: 930px)");
const mac = /mac|iphone|ipad|ipod/i.test(navigator.userAgentData?.platform || navigator.platform);
const hint = mac ? "⌘ K" : "Ctrl K";
const data = JSON.parse(byId("find-data").textContent);
let view;
let previousFocus;
let timer;
const trail = [];

// Tab-rekkjefølgja følgjer plasseringa av dei synlege knappane.
function placeButton() {
  menu.parentElement.insertBefore(toggle, mobile.matches ? menu : null);
}

function labelButton() {
  toggle.setAttribute("aria-expanded", String(!panel.hidden));
  toggle.title = panel.hidden ? "Finn svar (" + hint + ")" : "Lukk søket (Esc)";
  toggle.querySelector("kbd").textContent = panel.hidden ? hint : "Esc";
}

function display(next, focus = false) {
  clear.hidden = !question.value;
  // Ikkje start animasjonen på nytt når fleire bokstavar gir same svar.
  if (
    !focus &&
    question.value &&
    !output.querySelector(".back") &&
    view &&
    Object.keys(view).length === Object.keys(next).length &&
    Object.keys(next).every((key) => view[key] === next[key])
  )
    return;
  view = next;
  output.replaceChildren();
  if (trail.length) output.append(backButton(() => display(trail.pop(), true)));
  output.append(renderAnswer(next, data, show));
  if (drawer.open) drawer.scrollTop = 0;
  clearTimeout(timer);
  announce.textContent = "";
  const heading = output.querySelector(".res-title");
  if (focus) {
    (heading || output.querySelector(".qline") || output.querySelector("button"))?.focus({
      preventScroll: true,
    });
  } else if (question.value) {
    timer = setTimeout(() => {
      announce.textContent =
        heading?.textContent ||
        "Vel mellom " + output.querySelectorAll(".qline").length + " snarvegar.";
    }, 300);
  }
}

function reset() {
  question.value = "";
  trail.length = 0;
  display({ kind: "home" });
}

function show(next) {
  if (next.kind === "home") {
    reset();
    question.focus();
    return;
  }
  trail.push(view);
  display(next, true);
}

function openSearch(keyboard) {
  previousFocus = keyboard ? document.activeElement : toggle;
  if (menu.getAttribute("aria-expanded") === "true") menu.click();
  byId("more").open = false;
  reset();
  panel.hidden = false;
  labelButton();
  if (poster && poster.getBoundingClientRect().top >= 0) {
    lettering.after(panel);
    poster.classList.add("finding");
    lettering.inert = true;
  } else {
    // På undersider og lenger nede på framsida skal ein behalde leseposisjonen.
    drawer.showModal();
  }
  (keyboard || !touch.matches ? question : panel).focus({ preventScroll: true });
}

function dismiss(restore = true) {
  if (panel.hidden) return;
  panel.hidden = true;
  if (drawer.open) drawer.close();
  else {
    poster.classList.remove("finding");
    lettering.inert = false;
    drawer.append(panel);
  }
  labelButton();
  reset();
  if (restore) {
    const target =
      previousFocus !== document.body && previousFocus?.getClientRects().length
        ? previousFocus
        : toggle;
    target.focus({ preventScroll: true });
  }
}

toggle.addEventListener("click", () => (panel.hidden ? openSearch(false) : dismiss()));
byId("close-search").addEventListener("click", () => dismiss());
drawer.addEventListener("cancel", (event) => {
  event.preventDefault();
  dismiss();
});
drawer.addEventListener("click", (event) => {
  if (event.target === drawer) dismiss();
});
menu.addEventListener("click", () => dismiss(false));
byId("navList").addEventListener("click", (event) => {
  if (event.target.closest("a,summary")) dismiss(false);
});
window.addEventListener("pagehide", () => dismiss(false));
clear.addEventListener("click", () => {
  reset();
  question.focus();
});
question.addEventListener("input", () => {
  trail.length = 0;
  display(findAnswer(question.value, data));
});

output.addEventListener("click", (event) => {
  const shortcut = event.target.closest("[data-show]")?.dataset.show;
  if (shortcut) {
    show(shortcut === "match" ? findAnswer("kamp", data) : { kind: shortcut });
    return;
  }
  const link = event.target.closest("a[href]");
  if (!link || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  if (link.origin !== location.origin || link.pathname !== location.pathname) return;
  dismiss(false);
  if (link.hash) {
    const tab = [...document.querySelectorAll(".kitbtn")].find((tab) => tab.hash === link.hash);
    if (tab) {
      event.preventDefault();
      tab.click();
      byId("lag").scrollIntoView();
      tab.focus({ preventScroll: true });
    } else {
      byId(link.hash.slice(1))?.focus({ preventScroll: true });
    }
  }
});

panel.addEventListener("keydown", (event) => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const { key, target } = event;
  if (target === question && (key === "Enter" || key === "ArrowDown")) {
    event.preventDefault();
    output.querySelector(".qline, .result a, .result button")?.focus();
  } else if (target.matches(".qline") && (key === "ArrowDown" || key === "ArrowUp")) {
    event.preventDefault();
    const rows = [...output.querySelectorAll(".qline")];
    const index = rows.indexOf(target) + (key === "ArrowUp" ? -1 : 1);
    (rows[index] || question).focus();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.isComposing || event.defaultPrevented) return;
  if (event.key === "Escape" && !panel.hidden) {
    event.preventDefault();
    dismiss();
    return;
  }
  const command =
    event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey) && !event.shiftKey;
  if (!command || event.altKey) return;
  if (event.target !== question && event.target.closest("textarea,input,select,[contenteditable]"))
    return;
  event.preventDefault();
  if (panel.hidden) openSearch(true);
  else {
    question.focus();
    question.select();
    if (!drawer.open && question.getBoundingClientRect().top < 0) {
      panel.scrollIntoView({ block: "start" });
    }
  }
});

placeButton();
mobile.addEventListener("change", placeButton);
labelButton();
toggle.hidden = false;
