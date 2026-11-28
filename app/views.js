// Page views for NationStat: each view renders into #app and wires its own
// controls. Every number shown comes from app/data.js with its source year;
// nothing on these pages is placeholder text.

import { fmtInt, fmtDecimal, fmtMoneyBn, fmtMoney, fmtPct, fmtDensity, fmtSource } from "./format.js";
import { drawLineChart, drawBarChart } from "./charts.js";
import { NS_COUNTRIES, NS_INDICATORS, NS_META } from "./data.js";

export function countryByCode(code) {
  return NS_COUNTRIES.find((c) => c.code === code) || NS_COUNTRIES[0];
}

function esc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function rankOf(country, key) {
  const sorted = [...NS_COUNTRIES]
    .filter((c) => c[key] !== null && c[key] !== undefined)
    .sort((a, b) => b[key] - a[key]);
  const i = sorted.findIndex((c) => c.code === country.code);
  return i === -1 ? null : i + 1;
}

function counted(key) {
  return NS_COUNTRIES.filter((c) => c[key] !== null && c[key] !== undefined).length;
}

function kpiCard(label, value, note) {
  return (
    '<div class="kpi"><div class="kpi-label">' + label + "</div>" +
    '<div class="kpi-value">' + value + "</div>" +
    '<div class="kpi-note">' + note + "</div></div>"
  );
}

function indicatorRow(country, key) {
  const meta = NS_INDICATORS[key];
  const value = country[key];
  const year = country[key + "Y"];
  let shown;
  if (key === "pop" || key === "area") shown = fmtInt(value);
  else if (key === "gdp") shown = fmtMoneyBn(value);
  else if (key === "gdppc") shown = fmtMoney(value);
  else if (key === "unemp" || key === "popgrow" || key === "gdpgrow" || key === "literacy") shown = fmtPct(value);
  else if (key === "life") shown = value === null ? "n/a" : fmtDecimal(value, 1) + " years";
  else if (key === "infmort") shown = value === null ? "n/a" : fmtDecimal(value, 1);
  else shown = fmtDecimal(value, 1);
  return (
    "<tr><th scope=\"row\">" + meta.label + "</th><td>" + shown + "</td>" +
    "<td>" + meta.unit + "</td><td>" + fmtSource(year) + "</td></tr>"
  );
}

export function renderOverview(app, state, redraw) {
  const country = countryByCode(state.country);
  const popRank = rankOf(country, "pop");
  const gdpRank = rankOf(country, "gdp");
  const density = fmtDensity(country.pop, country.area);
  const options = NS_COUNTRIES.map(
    (c) => '<option value="' + c.code + '"' + (c.code === country.code ? " selected" : "") + ">" + esc(c.name) + "</option>",
  ).join("");
  const quick = ["USA", "CHN", "IND", "IDN", "BRA", "JPN"].map(
    (code) => {
      const c = countryByCode(code);
      return '<button type="button" class="quick-pick' + (c.code === country.code ? " active" : "") + '" data-code="' + c.code + '">' + esc(c.name) + "</button>";
    },
  ).join("");

  app.innerHTML =
    '<section class="page-head">' +
    "<h1>" + esc(country.name) + "</h1>" +
    '<p class="lede">' + esc(country.region) + " · All figures below are the latest the World Bank publishes for this country, each with its year.</p>" +
    '<div class="picker"><label for="country-search">Find a country</label>' +
    '<input id="country-search" type="search" placeholder="Type to filter — try Japan or Kenya" autocomplete="off" />' +
    '<label for="country-select">Country</label>' +
    '<select id="country-select">' + options + "</select></div>" +
    '<div class="quick-picks" aria-label="Popular countries">' + quick + "</div>" +
    "</section>" +
    '<section class="kpis" aria-label="Key figures">' +
    kpiCard("Population", fmtInt(country.pop), fmtSource(country.popY) + (popRank ? " · #" + popRank + " of " + counted("pop") : "")) +
    kpiCard("GDP", fmtMoneyBn(country.gdp), fmtSource(country.gdpY) + (gdpRank ? " · #" + gdpRank + " of " + counted("gdp") : "")) +
    kpiCard("GDP per capita", fmtMoney(country.gdppc), fmtSource(country.gdppcY)) +
    kpiCard("Unemployment", fmtPct(country.unemp), fmtSource(country.unempY)) +
    kpiCard("Life expectancy", country.life === null ? "n/a" : fmtDecimal(country.life, 1) + " years", fmtSource(country.lifeY)) +
    kpiCard("Population density", density, "People per sq km of land") +
    "</section>" +
    '<section class="facts"><h2>In short</h2><p>' +
    "With " + fmtInt(country.pop) + " people, " + esc(country.name) + " is the " +
    (popRank ? ordinal(popRank) : "") + " most populous of the " + NS_COUNTRIES.length +
    " countries in this set. Its economy is worth " + fmtMoneyBn(country.gdp) +
    (gdpRank ? " (the " + ordinal(gdpRank) + " largest)" : "") + ", or " + fmtMoney(country.gdppc) +
    " per person. Life expectancy is " + (country.life === null ? "not reported" : fmtDecimal(country.life, 1) + " years") +
    ", unemployment is " + fmtPct(country.unemp) + ", and the population " +
    (country.popgrow === null ? "growth is not reported" : (country.popgrow >= 0 ? "grows " : "shrinks ") + fmtPct(Math.abs(country.popgrow)) + " a year") +
    ".</p></section>" +
    '<section class="charts"><h2>Trends, 2014–2023</h2>' +
    '<div class="chart-grid">' +
    '<figure class="chart-card"><figcaption>Population (millions)</figcaption><div class="chart-wrap"><canvas id="chart-pop" class="chart"></canvas><div class="chart-tip"></div></div></figure>' +
    '<figure class="chart-card"><figcaption>GDP (US$ billions)</figcaption><div class="chart-wrap"><canvas id="chart-gdp" class="chart"></canvas><div class="chart-tip"></div></div></figure>' +
    "</div></section>" +
    '<section class="detail"><h2>All indicators</h2>' +
    '<table class="data-table"><thead><tr><th>Indicator</th><th>Value</th><th>Unit</th><th>Source</th></tr></thead><tbody>' +
    ["pop", "gdp", "gdppc", "unemp", "life", "popgrow", "area", "gdpgrow", "literacy", "infmort"]
      .map((key) => indicatorRow(country, key))
      .join("") +
    "</tbody></table>" +
    '<p class="table-note">Density is population divided by land area. “n/a” means the World Bank reports no value for that indicator in 2014–2023.</p>' +
    "</section>";

  const search = app.querySelector("#country-search");
  const select = app.querySelector("#country-select");
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase();
    for (const opt of select.options) {
      const c = countryByCode(opt.value);
      opt.hidden = q !== "" && !c.name.toLowerCase().includes(q) && !c.code.toLowerCase().includes(q);
    }
    const first = [...select.options].find((o) => !o.hidden);
    if (first) select.value = first.value;
  });
  select.addEventListener("change", () => {
    state.country = select.value;
    renderOverview(app, state, redraw);
  });
  for (const btn of app.querySelectorAll(".quick-pick")) {
    btn.addEventListener("click", () => {
      state.country = btn.dataset.code;
      renderOverview(app, state, redraw);
    });
  }

  redraw.charts = () => {
    drawLineChart(app.querySelector("#chart-pop"), NS_META.years, country.popS, {
      label: "Population",
      formatValue: (v) => fmtDecimal(v, 1) + "m",
      color: "#0f766e",
    });
    drawLineChart(app.querySelector("#chart-gdp"), NS_META.years, country.gdpS, {
      label: "GDP",
      formatValue: (v) => "$" + fmtDecimal(v, 0) + "bn",
      color: "#2563eb",
    });
  };
  requestAnimationFrame(redraw.charts);
}

function ordinal(n) {
  if (n % 100 >= 11 && n % 100 <= 13) return n + "th";
  if (n % 10 === 1) return n + "st";
  if (n % 10 === 2) return n + "nd";
  if (n % 10 === 3) return n + "rd";
  return n + "th";
}

export function renderCompare(app, state, redraw) {
  const [a, b, c] = state.compare.map(countryByCode);
  const key = state.compareIndicator;
  const meta = NS_INDICATORS[key];
  const selects = [0, 1, 2].map((i) => {
    const current = state.compare[i];
    const opts = NS_COUNTRIES.map(
      (cc) => '<option value="' + cc.code + '"' + (cc.code === current ? " selected" : "") + ">" + esc(cc.name) + "</option>",
    ).join("");
    return (
      '<label>Country ' + (i + 1) + '<select data-slot="' + i + '">' + opts + "</select></label>"
    );
  }).join("");
  const indOpts = Object.keys(NS_INDICATORS).map(
    (k) => '<option value="' + k + '"' + (k === key ? " selected" : "") + ">" + NS_INDICATORS[k].label + "</option>",
  ).join("");

  const rows = Object.keys(NS_INDICATORS).map((k) => {
    const m = NS_INDICATORS[k];
    const cells = [a, b, c].map((cc) => {
      const v = cc[k];
      let shown = "n/a";
      if (v !== null && v !== undefined) {
        if (k === "pop" || k === "area") shown = fmtInt(v);
        else if (k === "gdp") shown = fmtMoneyBn(v);
        else if (k === "gdppc") shown = fmtMoney(v);
        else if (k === "life") shown = fmtDecimal(v, 1);
        else shown = fmtDecimal(v, 1);
      }
      return "<td>" + shown + "</td>";
    }).join("");
    return "<tr><th scope=\"row\">" + m.label + "</th>" + cells + "<td>" + m.unit + "</td></tr>";
  }).join("");

  app.innerHTML =
    '<section class="page-head"><h1>Compare countries</h1>' +
    '<p class="lede">Pick up to three countries and put their headline statistics side by side. Every figure is the latest the World Bank publishes, with its year in the table below.</p>' +
    '<div class="compare-pickers">' + selects + "</div>" +
    '<div class="compare-pickers"><label>Chart indicator<select id="compare-indicator">' + indOpts + "</select></label></div>" +
    "</section>" +
    '<section class="charts"><h2>' + esc(meta.label) + " — " + [a, b, c].map((cc) => esc(cc.name)).join(" vs ") + "</h2>" +
    '<figure class="chart-card"><figcaption>' + esc(meta.label) + " (" + esc(meta.unit) + ")</figcaption>" +
    '<div class="chart-wrap"><canvas id="chart-compare" class="chart"></canvas><div class="chart-tip"></div></div></figure>' +
    "</section>" +
    '<section class="detail"><h2>Side by side</h2>' +
    '<table class="data-table"><thead><tr><th>Indicator</th><th>' + esc(a.name) + "</th><th>" + esc(b.name) + "</th><th>" + esc(c.name) + "</th><th>Unit</th></tr></thead>" +
    "<tbody>" + rows + "</tbody></table>" +
    '<p class="table-note">Years differ by indicator and country; the overview page shows each figure with its year.</p></section>';

  for (const sel of app.querySelectorAll("select[data-slot]")) {
    sel.addEventListener("change", () => {
      state.compare[Number(sel.dataset.slot)] = sel.value;
      renderCompare(app, state, redraw);
    });
  }
  app.querySelector("#compare-indicator").addEventListener("change", (e) => {
    state.compareIndicator = e.target.value;
    renderCompare(app, state, redraw);
  });

  redraw.charts = () => {
    const fmt = key === "pop" || key === "area" ? fmtInt : key === "gdp" ? fmtMoneyBn : key === "gdppc" ? fmtMoney : fmtDecimal;
    drawBarChart(app.querySelector("#chart-compare"), [a, b, c].map((cc) => ({ name: cc.name, value: cc[key] })), {
      formatValue: (v) => fmt(v, 1),
    });
  };
  requestAnimationFrame(redraw.charts);
}

export function renderRankings(app, state, redraw) {
  const key = state.rankIndicator;
  const region = state.rankRegion;
  const meta = NS_INDICATORS[key];
  const indOpts = Object.keys(NS_INDICATORS).map(
    (k) => '<option value="' + k + '"' + (k === key ? " selected" : "") + ">" + NS_INDICATORS[k].label + "</option>",
  ).join("");
  const regions = ["All regions", ...new Set(NS_COUNTRIES.map((c) => c.region))];
  const regOpts = regions.map(
    (r) => '<option value="' + esc(r) + '"' + (r === region ? " selected" : "") + ">" + esc(r) + "</option>",
  ).join("");

  let rows = NS_COUNTRIES.filter((c) => region === "All regions" || c.region === region);
  rows = rows.filter((c) => c[key] !== null && c[key] !== undefined);
  rows.sort((x, y) => (state.rankDir === "asc" ? x[key] - y[key] : y[key] - x[key]));
  const body = rows.map((c, i) => {
    const v = c[key];
    let shown;
    if (key === "pop" || key === "area") shown = fmtInt(v);
    else if (key === "gdp") shown = fmtMoneyBn(v);
    else if (key === "gdppc") shown = fmtMoney(v);
    else if (key === "life") shown = fmtDecimal(v, 1);
    else shown = fmtDecimal(v, 1);
    return (
      "<tr><td>" + (i + 1) + "</td><td><a href=\"#/\" data-country=\"" + c.code + "\">" + esc(c.name) + "</a></td>" +
      "<td>" + esc(c.region) + "</td><td>" + shown + "</td><td>" + fmtSource(c[key + "Y"]) + "</td></tr>"
    );
  }).join("");

  app.innerHTML =
    '<section class="page-head"><h1>Rankings</h1>' +
    '<p class="lede">All ' + NS_COUNTRIES.length + ' countries in this set, ranked by the indicator you choose. Click a country to open its overview.</p>' +
    '<div class="compare-pickers"><label>Indicator<select id="rank-indicator">' + indOpts + "</select></label>" +
    '<label>Region<select id="rank-region">' + regOpts + "</select></label></div>" +
    "</section>" +
    '<section class="detail"><h2>' + esc(meta.label) + " — " + esc(meta.unit) + "</h2>" +
    '<table class="data-table"><thead><tr><th>#</th><th>Country</th><th>Region</th>' +
    '<th><button type="button" id="rank-sort" class="sort-btn">Value ' + (state.rankDir === "asc" ? "↑" : "↓") + "</button></th><th>Source</th></tr></thead>" +
    "<tbody>" + body + "</tbody></table>" +
    '<p class="table-note">' + rows.length + " countries have a value for this indicator. Countries without one are left out rather than shown as zero.</p></section>";

  app.querySelector("#rank-indicator").addEventListener("change", (e) => {
    state.rankIndicator = e.target.value;
    renderRankings(app, state, redraw);
  });
  app.querySelector("#rank-region").addEventListener("change", (e) => {
    state.rankRegion = e.target.value;
    renderRankings(app, state, redraw);
  });
  app.querySelector("#rank-sort").addEventListener("click", () => {
    state.rankDir = state.rankDir === "asc" ? "desc" : "asc";
    renderRankings(app, state, redraw);
  });
  for (const link of app.querySelectorAll("a[data-country]")) {
    link.addEventListener("click", () => {
      state.country = link.dataset.country;
    });
  }
  redraw.charts = () => {};
}

export function renderSources(app, state, redraw) {
  const rows = Object.keys(NS_INDICATORS).map((k) => {
    const m = NS_INDICATORS[k];
    const years = NS_COUNTRIES.map((c) => c[k + "Y"]).filter((y) => y !== null);
    const span = years.length ? Math.min(...years) + "–" + Math.max(...years) : "n/a";
    return (
      "<tr><th scope=\"row\">" + m.label + "</th><td>" + m.code + "</td><td>" + m.unit + "</td>" +
      "<td>" + m.about + "</td><td>" + span + "</td></tr>"
    );
  }).join("");

  app.innerHTML =
    '<section class="page-head"><h1>Sources &amp; methods</h1>' +
    '<p class="lede">Every figure on NationStat comes from one place, so you can check it yourself.</p></section>' +
    '<section class="detail"><h2>Where the numbers come from</h2>' +
    '<p>All figures are from the <strong>World Bank Open Data — World Development Indicators</strong> ' +
    "(api.worldbank.org), retrieved " + NS_META.retrieved + ". Each figure on the site shows the year it is from " +
    "next to it. The latest year is 2023 for most indicators; a few, such as adult literacy, are older for some " +
    "countries because the World Bank publishes them less often.</p>" +
    '<table class="data-table"><thead><tr><th>Indicator</th><th>World Bank code</th><th>Unit</th><th>What it measures</th><th>Years in use</th></tr></thead>' +
    "<tbody>" + rows + "</tbody></table></section>" +
    '<section class="detail"><h2>How to read the site</h2><ul class="methods">' +
    "<li><strong>Latest value:</strong> the most recent year the World Bank reports, in the 2014–2023 window.</li>" +
    "<li><strong>Trends:</strong> yearly values from 2014 to 2023; a gap in a line means that year is not reported.</li>" +
    "<li><strong>Density:</strong> population divided by land area, computed here, not published as such.</li>" +
    "<li><strong>Rounding:</strong> populations are whole people, money is rounded to the nearest dollar or tenth of a billion, rates to one decimal place.</li>" +
    "<li><strong>Missing values:</strong> shown as “n/a”, never as zero — a missing value is not a small one.</li>" +
    "<li><strong>Coverage:</strong> " + NS_COUNTRIES.length + " countries across every world region, chosen for size and variety rather than any ranking.</li>" +
    "</ul></section>";
  redraw.charts = () => {};
}
