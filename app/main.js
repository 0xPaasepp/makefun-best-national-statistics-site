// NationStat bootstrap: hash routing, shared state and resize handling.
// The four views live in views.js; this file only decides which one shows
// and keeps the navigation in step with the address bar.

import { renderOverview, renderCompare, renderRankings, renderSources, countryByCode } from "./views.js";

const state = {
  route: "overview",
  country: "USA",
  compare: ["USA", "CHN", "IND"],
  compareIndicator: "gdp",
  rankIndicator: "pop",
  rankRegion: "All regions",
  rankDir: "desc",
};

const redraw = { charts: () => {} };
const app = document.getElementById("app");
const navLinks = document.querySelectorAll("[data-route]");

function currentRoute() {
  const hash = location.hash || "#/";
  if (hash.startsWith("#/compare")) return "compare";
  if (hash.startsWith("#/rankings")) return "rankings";
  if (hash.startsWith("#/sources")) return "sources";
  return "overview";
}

function render() {
  state.route = currentRoute();
  let pageLabel;
  if (state.route === "compare") pageLabel = "Compare countries";
  else if (state.route === "rankings") pageLabel = "Rankings";
  else if (state.route === "sources") pageLabel = "Sources & methods";
  else pageLabel = countryByCode(state.country).name;
  document.title = pageLabel + " — NationStat";
  for (const link of navLinks) {
    const active = link.dataset.route === state.route;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (state.route === "compare") renderCompare(app, state, redraw);
  else if (state.route === "rankings") renderRankings(app, state, redraw);
  else if (state.route === "sources") renderSources(app, state, redraw);
  else renderOverview(app, state, redraw);
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", render);

let resizeTimer = null;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => redraw.charts(), 150);
});

render();
