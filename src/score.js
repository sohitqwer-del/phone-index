// Phone Index scoring. Shared by the CLI (scripts/score.mjs) and the web page.
// build.mjs inlines this file into index.html with the `export` keywords removed.

export const CATEGORIES = ["camera", "display", "cpu", "price", "size"];

// Screen-size fit: 10 when the screen matches your preferred size, losing 2
// points per 0.1 inch away (0.5 inch off = 0). Unknown size counts as 5.
export function sizeScore(screen, pref) {
  if (!pref) return null;
  if (!(screen > 0)) return 5;
  return Math.max(0, 10 - 20 * Math.abs(screen - pref));
}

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
  for (const k of CATEGORIES) out[k] = sum ? Math.max(0, Number(weights[k]) || 0) / sum : (k === "size" ? 0 : 0.25);
  return out;
}

// Total out of 100.
export function totalScore(grades, price, fullCreditAt, weights, fit = null) {
  const w = normaliseWeights(weights);
  const p = priceScore(price, fullCreditAt);
  if (p === null) return null;
  const f = fit == null ? 0 : fit;
  const ws = fit == null ? 0 : w.size;
  const scale = fit == null && w.size < 1 ? 1 / (1 - w.size) : 1; // no size preference: ignore the size weight
  return 10 * scale * (w.camera * grades.camera + w.display * grades.display + w.cpu * grades.cpu + w.price * p + ws * f);
}

// ---------- variants and offers ----------
// prices[region].variants lists every RAM/storage option. `storage` asks for the
// cheapest variant with at least that much storage (0 = cheapest of all).
// `pick` maps phone id -> storage_gb to force one variant.
export function variantsOf(listing) {
  if (!listing) return [];
  if (listing.variants && listing.variants.length) return listing.variants.filter(v => v.price > 0).slice().sort((a, b) => a.price - b.price);
  return [{ ram_gb: listing.ram_gb || null, storage_gb: listing.storage_gb || null, price: listing.price, site: null, url: listing.source }];
}

export function chooseVariant(listing, storage = 0, picked = null) {
  const vs = variantsOf(listing);
  if (picked != null) {
    const v = vs.find(v => v.storage_gb === picked);
    if (v) return v;
  }
  return vs.find(v => !storage || (v.storage_gb || 0) >= storage) || null;
}

// Value of one offer at a given price. Offers can be a flat amount or a
// percentage with an optional cap, and can need a minimum spend.
export function offerValue(o, price, variant) {
  if (o.min_spend && price < o.min_spend) return 0;
  if (o.storage_gb && variant && variant.storage_gb && !o.storage_gb.includes(variant.storage_gb)) return 0;
  let v = o.amount || 0;
  if (o.percent) v = Math.max(v, price * o.percent / 100);
  if (o.cap) v = Math.min(v, o.cap);
  return Math.min(v, price * 0.5);
}

// Short store key: "Amazon.in" -> "amazon", "Samsung.com" -> "samsung".
export const storeKey = site => (String(site || "").toLowerCase().match(/[a-z]+/) || [""])[0];

// The price to apply an offer to: that store's listing for this variant, or the
// launch price when the store's listing is unknown (brand stores sell near MRP).
function priceAt(variant, site, fallback) {
  if (!site) return fallback;
  const k = storeKey(site);
  if (variant && storeKey(variant.site) === k) return variant.price;
  const l = variant && (variant.listed || []).find(l => storeKey(l.site) === k && l.in_stock !== false);
  if (l) return l.price;
  return (variant && variant.launch_price) || fallback;
}

// offerMode: "listed" | "bank" | "bank_exchange". student: also consider
// student offers. Each offer applies to the price at its own store. Bank and
// exchange add up unless either is marked stacks:false (then the bigger one).
// Student offers are never stacked. The cheapest result wins.
export function effectivePrice(price, offers, { offerMode = "listed", student = false, variant = null } = {}) {
  let best = { price, saved: 0, applied: [] };
  const consider = (base, applied) => {
    const pay = base - applied.reduce((s, a) => s + a.value, 0);
    if (pay < best.price) best = { price: pay, saved: price - pay, applied: applied.map(a => ({ ...a, base })), store: applied[0] && (applied[0].offer.store_site || applied[0].offer.site) };
  };
  const list = offers || [];
  const stores = [...new Set(list.map(o => storeKey(o.site)))];
  if (offerMode !== "listed") {
    for (const k of stores) {
      const here = list.filter(o => storeKey(o.site) === k);
      const site = (here[0] || {}).site;
      const base = priceAt(variant, site, price);
      const top = types => { let t = null; for (const o of here) if (types.includes(o.type)) { const v = offerValue(o, base, variant); if (v > 0 && (!t || v > t.value)) t = { offer: o, value: v }; } return t; };
      const useBank = offerMode === "bank" || offerMode === "bank_exchange";
      const b = useBank ? top(["bank", "coupon"]) : null;
      const coupon = !useBank || (b && b.offer.type === "coupon") ? null : top(["coupon"]);
      const parts = [b, coupon].filter(Boolean);
      if (offerMode === "bank_exchange" || offerMode === "exchange") {
        const e = top(["exchange"]);
        if (e) {
          if (b && (b.offer.stacks === false || e.offer.stacks === false)) { if (e.value > b.value) parts[0] = e; }
          else parts.push(e);
        }
      }
      if (parts.length) consider(base, parts);
    }
  }
  if (student) {
    for (const o of list) if (o.type === "student") {
      const base = priceAt(variant, o.store_site || o.site, price), v = offerValue(o, base, variant);
      if (v > 0) consider(base, [{ offer: o, value: v }]);
    }
  }
  return { price: Math.round(best.price), saved: Math.round(best.saved), applied: best.applied, store: best.store || null };
}

// Rank every phone that has a price in `region`. Optionally add deal scenarios
// as extra rows (flagged with `scenario`).
export function rank(data, { region = "IN", weights, maxPrice = Infinity, minPrice = 0, includeOutOfStock = true, includeScenarios = false, excludeBrands = [], storage = 0, pick = {}, offerMode = "listed", student = false, sizePref = null } = {}) {
  const r = data.meta.regions[region];
  if (!r) throw new Error(`Unknown region: ${region}`);
  const w = { size: 0, ...(weights || data.meta.default_weights) };
  const rows = [];
  for (const ph of data.phones) {
    if (excludeBrands.includes(ph.brand)) continue;
    const pr = ph.prices && ph.prices[region];
    if (!pr) continue;
    const variant = chooseVariant(pr, storage, pick[ph.id]);
    if (variant && (includeOutOfStock || pr.status !== "out_of_stock")) {
      const offers = (ph.offers && ph.offers[region]) || [];
      const eff = effectivePrice(variant.price, offers, { offerMode, student, variant });
      // Buy link: the store whose offer produced this price, else the cheapest listing.
      let buySite = null, buyUrl = null;
      if (eff.store) {
        const k = storeKey(eff.store);
        const l = storeKey(variant.site) === k ? { site: variant.site, url: variant.url } : (variant.listed || []).find(l => storeKey(l.site) === k);
        buySite = l ? l.site : eff.store;
        buyUrl = (l && l.url) || (eff.applied[0] && eff.applied[0].offer.url) || null;
      }
      if (eff.price <= maxPrice && eff.price >= minPrice) rows.push(makeRow(ph, eff.price, pr, null, r, w, { variant, listed: variant.price, saved: eff.saved, applied: eff.applied, sizePref, buySite, buyUrl }));
    }
    if (includeScenarios && ph.scenarios) {
      for (const s of ph.scenarios) {
        if (s.region === region && s.price <= maxPrice && s.price >= minPrice) rows.push(makeRow(ph, s.price, pr, s, r, w, { variant: s.storage_gb ? { storage_gb: s.storage_gb, ram_gb: s.ram_gb || null } : null, listed: s.price, saved: 0, applied: [], sizePref }));
      }
    }
  }
  return rows.sort((a, b) => b.total - a.total);
}

export function variantLabel(v) {
  if (!v || !v.storage_gb) return "";
  const st = v.storage_gb >= 1024 ? v.storage_gb / 1024 + " TB" : v.storage_gb + " GB";
  return v.ram_gb ? `${v.ram_gb} GB + ${st}` : st;
}

export function makeRow(ph, price, listing, scenario, r, w, x = {}) {
  return {
    id: ph.id,
    name: ph.name,
    brand: ph.brand,
    price,
    listed: x.listed != null ? x.listed : price,
    saved: x.saved || 0,
    applied: x.applied || [],
    variant: x.variant || null,
    variantLabel: variantLabel(x.variant),
    grades: ph.grades,
    screen_in: ph.screen_in || null,
    sizeFit: sizeScore(ph.screen_in, x.sizePref),
    priceScore: priceScore(price, r.price_full_credit_at),
    total: totalScore(ph.grades, price, r.price_full_credit_at, w, sizeScore(ph.screen_in, x.sizePref)),
    status: scenario ? "scenario" : (listing && listing.status) || "listed",
    storage_gb: (x.variant && x.variant.storage_gb) || (listing && listing.storage_gb),
    provisional: !!ph.provisional,
    compact: !!ph.compact,
    scenario: scenario ? scenario.label : null,
    note: (scenario && scenario.note) || (listing && listing.note) || ph.provisional_note || null,
    source: (scenario && scenario.source) || x.buyUrl || (x.variant && x.variant.url) || (listing && listing.source) || null,
    site: x.buySite || (x.variant && x.variant.site) || null,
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
      for (const v of (p && p.variants) || []) if (!(v.price > 0) || !(v.storage_gb > 0)) errors.push(`${where}: every variant needs a positive price and storage_gb`);
    }
    for (const [region, list] of Object.entries(ph.offers || {})) {
      for (const o of list) if (!["bank", "exchange", "student", "coupon"].includes(o.type) || !(o.amount > 0 || o.percent > 0)) errors.push(`${where}: offers.${region} entries need type bank|exchange|student|coupon and an amount or percent`);
    }
    for (const s of ph.scenarios || []) {
      if (!data.meta.regions[s.region] || !(s.price > 0) || !s.label) errors.push(`${where}: each scenario needs region, label and a positive price`);
    }
  }
  return errors;
}
