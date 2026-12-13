# Phone Index

An open, evidence-backed smartphone index for **India** and the **US**. It scores
phones on camera, display, performance and price, then shows value frontiers
and the lab figures behind every grade.

**Live page:** see the GitHub Pages link in the repo's About section.

## What you get

- **Ranking** of 42 phones, from ₹30,000 midrangers to ₹1.5 lakh flagships.
- **Your own weights.** Move the sliders or pick a preset (Balanced, Camera first, Gaming, Value).
- **Score vs price scatter** with an **efficient-frontier line** (no cheaper phone scores higher) and a **best-value zone**. Switch the vertical axis between Index, Camera, Performance and Display.
- **Camera vs performance** scatter, with dot size showing price.
- **Offer prices.** See how a bank offer, exchange deal or shop quote changes a phone's rank.
- **Evidence table** with lab camera scores, measured brightness, Geekbench 6 results, stock status and source links.
- **India ₹ and US $ views.** Brands not sold in the US drop out of the US view.

## How it works

```
data/phones.json ──► src/score.js ──► scripts/build.mjs ──► index.html
   grades, prices,      formula          validates data,       one self-contained
   evidence, offers                      inlines everything    page (works offline)
```

### The formula

```
Index = 10 × ( w_camera  × camera grade
             + w_display × display grade
             + w_cpu     × performance grade
             + w_price   × price score )
```

Weights are scaled to add up to 100%. The default is camera 35%, display 20%,
performance 20% and price 25%.

| Input | How it's set |
|---|---|
| **Camera grade** (0–10) | Judgment based on lab camera scores (PhoneArena), DXOMARK and reviews. Zoom hardware and consistency count. |
| **Display grade** (0–10) | Judgment based on measured brightness (nits at 20% APL), panel, refresh rate and reviews. |
| **Performance grade** (0–10) | Geekbench 6 multicore ÷ 1,100, capped at 10. |
| **Price score** (0–10) | 10 at or below ₹30,000 (India) or $400 (US). Above that: `10 × √(full-credit price ÷ price)`. |

Doubling the price costs about 29% of the price score. A square root keeps
expensive phones in the race when they are clearly better.

### Prices

- **India:** listed retail prices before student, bank-card or exchange offers.
- **US:** launch MSRP for the base model, not street price.
- Each region uses its own price scale. Compare phones within a region, not across regions.

### Limits

- Gaps under 1 point are too small to decide on.
- Camera and display grades are informed judgments, not raw lab numbers. Phones
  marked `provisional` (for example, the Motorola Signature 27) have no lab tests yet.
- Battery life, software support, size and weight are not in the score.
- Prices change daily. Check the live listing before you buy.

## Use it

```bash
npm run build                                   # rebuild index.html after editing data
node scripts/score.mjs                          # India ranking, default weights
node scripts/score.mjs --region US              # US ranking
node scripts/score.mjs --weights 55,15,10,20    # camera,display,cpu,price
node scripts/score.mjs --max 90000 --deals      # include offer prices, ≤ ₹90,000
node scripts/score.mjs --csv > ranking.csv
```

No dependencies. Needs Node 18 or later.

## Contribute

1. Edit `data/phones.json`. Add a phone, fix a price or add an offer under `scenarios`.
2. Put a source URL in `source` for every price and offer.
3. Run `npm run build`. The build fails if a grade is outside 0–10, an ID is
   duplicated or a price is missing.
4. Open a pull request with `index.html` rebuilt.

### Phone entry

```json
{
  "id": "galaxy-s25-ultra",
  "name": "Galaxy S25 Ultra",
  "brand": "Samsung",
  "geekbench6_multi": 10105,
  "grades": { "camera": 9.5, "display": 9.2, "cpu": 9.2 },
  "evidence": { "phonearena_camera": 158, "display_nits_20apl": 2373 },
  "prices": {
    "IN": { "price": 88180, "storage_gb": 256, "status": "listed", "checked": "2026-12-04", "source": "https://…" },
    "US": { "price": 1299.99, "status": "launch_msrp" }
  },
  "scenarios": [ { "region": "IN", "label": "Bank offer", "price": 82000, "source": "https://…" } ]
}
```

Set a region to `null` when the phone isn't sold there. `status` is one of
`listed`, `out_of_stock`, `unverified`, `preorder`, `launch_msrp` or `tracker_price`.

## Sources

- Camera lab scores: [PhoneArena camera benchmarks](https://www.phonearena.com/phones/benchmarks/camera)
- Display brightness: [PhoneArena display benchmarks](https://www.phonearena.com/phones/benchmarks/display)
- CPU: [91mobiles processor rankings](https://www.91mobiles.com/hub/mobile-processors-ranking-list/) (Geekbench 6)
- Prices: Flipkart, Reliance Digital, Croma, brand stores and launch coverage, linked per phone in the data.

## License

MIT. The scores are opinions backed by the evidence shown, not lab certifications.
