// Number formatting for NationStat: every figure the site shows goes through
// these helpers so thousands, decimals and units are consistent everywhere.

export function fmtInt(value) {
  if (value === null || value === undefined) return "n/a";
  return Math.round(value).toLocaleString("en-US");
}

export function fmtDecimal(value, places) {
  if (value === null || value === undefined) return "n/a";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  });
}

export function fmtSigned(value, places) {
  if (value === null || value === undefined) return "n/a";
  const sign = value > 0 ? "+" : "";
  return sign + fmtDecimal(value, places);
}

export function fmtMoneyBn(value) {
  if (value === null || value === undefined) return "n/a";
  return "$" + fmtDecimal(value, 1) + "bn";
}

export function fmtMoney(value) {
  if (value === null || value === undefined) return "n/a";
  return "$" + fmtInt(value);
}

export function fmtPct(value) {
  if (value === null || value === undefined) return "n/a";
  return fmtDecimal(value, 1) + "%";
}

export function fmtCompact(value) {
  if (value === null || value === undefined) return "n/a";
  if (value >= 1e9) return fmtDecimal(value / 1e9, 2) + "bn";
  if (value >= 1e6) return fmtDecimal(value / 1e6, 1) + "m";
  if (value >= 1e3) return fmtDecimal(value / 1e3, 1) + "k";
  return fmtInt(value);
}

export function fmtDensity(pop, area) {
  if (pop === null || pop === undefined || !area) return "n/a";
  return fmtDecimal(pop / area, 1) + " /km²";
}

export function fmtSource(year) {
  return year ? "World Bank · " + year : "World Bank · n/a";
}
