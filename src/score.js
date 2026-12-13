// Phone Index scoring. Shared by the CLI (scripts/score.mjs) and the web page.
// build.mjs inlines this file into index.html with the `export` keywords removed.

export const CATEGORIES = ["camera", "display", "cpu", "price"];

// Price score: 10 at or below the region's full-credit price, then falls with
// the square root of the price. Doubling the price costs about 29% of the score.
export function priceScore(price, fullCreditAt) {
  if (!(price > 0)) return null;
  return Math.min(10, 10 * Math.sqrt(fullCreditAt / price));
}

// Weights can be any non-negative numbers; they are scaled to add up to 100%.
export function normaliseWeights(weights) {
  const sum = CATEGORIES.reduce((s, k) => s + Math.max(0, Number(weights[k]) || 0), 0);
  const out = {};
  for (const k of CATEGORIES) out[k] = sum ? Math.max(0, Number(weights[k]) || 0) / sum : 0.25;
  return out;
}

// Total out of 100.
export function totalScore(grades, price, fullCreditAt, weights) {
  const w = normaliseWeights(weights);
  const p = priceScore(price, fullCreditAt);
  if (p === null) return null;
  return 10 * (w.camera * grades.camera + w.display * grades.display + w.cpu * grades.cpu + w.price * p);
}

// Rank every phone that has a price in `region`. Optionally add deal scenarios
// as extra rows (flagged with `scenario`).
export function rank(data, { region = "IN", weights, maxPrice = Infinity, includeOutOfStock = true, includeScenarios = false, excludeBrands = [] } = {}) {
  const r = data.meta.regions[region];
  if (!r) throw new Error(`Unknown region: ${region}`);
  const w = weights || data.meta.default_weights;
  const rows = [];
  for (const ph of data.phones) {
    if (excludeBrands.includes(ph.brand)) continue;
    const pr = ph.prices && ph.prices[region];
    if (pr && pr.price <= maxPrice && (includeOutOfStock || pr.status !== "out_of_stock")) {
      rows.push(makeRow(ph, pr.price, pr, null, r, w));
    }
    if (includeScenarios && ph.scenarios) {
      for (const s of ph.scenarios) {
        if (s.region === region && s.price <= maxPrice) rows.push(makeRow(ph, s.price, pr, s, r, w));
      }
    }
  }
  return rows.sort((a, b) => b.total - a.total);
}

function makeRow(ph, price, listing, scenario, r, w) {
  return {
    id: ph.id,
    name: ph.name,
    brand: ph.brand,
    price,
    grades: ph.grades,
    priceScore: priceScore(price, r.price_full_credit_at),
    total: totalScore(ph.grades, price, r.price_full_credit_at, w),
    status: scenario ? "scenario" : (listing && listing.status) || "listed",
    storage_gb: listing && listing.storage_gb,
    provisional: !!ph.provisional,
    compact: !!ph.compact,
    scenario: scenario ? scenario.label : null,
    note: (scenario && scenario.note) || (listing && listing.note) || ph.provisional_note || null,
    source: (scenario && scenario.source) || (listing && listing.source) || null,
  };
}

export function formatPrice(price, region, data) {
  const r = data.meta.regions[region];
  const digits = region === "US" && price % 1 ? 2 : 0;
  return r.symbol + price.toLocaleString(r.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

// Basic checks so a bad pull request fails the build instead of the page.
export function validate(data) {
  const errors = [];
  const ids = new Set();
  for (const ph of data.phones) {
    const where = ph.id || ph.name || "(unnamed)";
    if (!ph.id || !ph.name || !ph.brand) errors.push(`${where}: id, name and brand are required`);
    if (ids.has(ph.id)) errors.push(`${where}: duplicate id`);
    ids.add(ph.id);
    for (const k of ["camera", "display", "cpu"]) {
      const g = ph.grades && ph.grades[k];
      if (typeof g !== "number" || g < 0 || g > 10) errors.push(`${where}: grades.${k} must be a number from 0 to 10`);
    }
    for (const region of Object.keys(ph.prices || {})) {
      if (!data.meta.regions[region]) errors.push(`${where}: unknown region ${region}`);
      const p = ph.prices[region];
      if (p !== null && !(p.price > 0)) errors.push(`${where}: prices.${region}.price must be positive or the region set to null`);
    }
    for (const s of ph.scenarios || []) {
      if (!data.meta.regions[s.region] || !(s.price > 0) || !s.label) errors.push(`${where}: each scenario needs region, label and a positive price`);
    }
  }
  return errors;
}
