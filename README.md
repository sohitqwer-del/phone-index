# Phone Index

An open, evidence-backed smartphone index for **India** and the **US**. It scores
phones on camera, display, performance and price, then shows value frontiers
and the lab figures behind every grade.

**Live page:** see the GitHub Pages link in the repo's About section.

## What you get

- **Ranking** of 115 phones sold new in India in 2026, from ₹16,000 budget phones to ₹1.9 lakh flagships and foldables. Phones not sold in India (such as the Sony Xperia 1 VIII) are listed with grades but not ranked.
- **Find my phone.** Four questions (budget after offers, storage, what matters most, which offers you can use) give a live top 3 with a reason for each.
- **Your preferences.** One-tap presets (Balanced, Camera, Gaming, Value, Compact) and a Fine-tune panel to weight camera, display, performance, price and **screen size fit**. A bar under the title always shows the weights in use.
- **Best for tabs.** Re-sort the ranking by Overall, Best camera, Fastest, Best display, Best value or Compact.
- **Search that forgives typos and voice input.** "galxy s25", "onepls 15", "pixle", "iphone eighteen pro" and "galaxy s twenty five" all find the right phone, with a "did you mean" suggestion.
- **Budget brackets** (under ₹25k up to over ₹1.2 lakh) on the price you actually pay, and **Offers I can use** checkboxes: bank card, old phone to exchange, student ID. Active filters show as chips you can remove one by one. On phones, filters open in a bottom sheet.
- **Compare** up to 4 phones: verdict, "reasons to pick each" with the size of every advantage, category winner badges, radar chart, and a full table with ✓ for the winner and ≈ for ties. "Differences only" hides identical rows. Suggestions (similar price, better camera, same brand), a copy-link button and a shareable URL (`#compare=galaxy-s25-ultra,oneplus-15`).
- **Phone panel** (`#phone=<id>`, Back closes it): score breakdown, variant picker, a **where to buy** table with each store's price, best offer and final price, how old the prices are, every offer with its conditions, lab evidence and sources. The Buy button opens the store whose offer gives the best price.
- **Charts:** score, camera, performance and display each plotted against price, with linked highlighting and an **efficient-frontier line** (no cheaper phone scores higher), plus camera vs performance.
- **Mobile layout** with a bottom tab bar, 44 px touch targets and 16 px inputs.
- **Every variant.** Each phone lists its RAM and storage options with the lowest price found on Amazon, Flipkart, Croma, the brand store and others. Score the cheapest variant, set a minimum storage (256 GB, 512 GB, 1 TB), or pick a variant for one phone.
- **Offers.** Score by listed price, after a bank-card offer, after an exchange bonus, or both. Turn on student offers. Every card, exchange and student offer is listed with its conditions and source.
- **Shop quotes and claims.** See how a shop quote or a claimed launch price would change a phone's rank.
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
             + w_price   × price score
             + w_size    × size fit )
```

Weights are scaled to add up to 100%. The default is camera 35%, display 20%,
performance 20%, price 25% and size 0%. Size fit is 10 when the screen matches
your preferred size and loses 2 points per 0.1 inch away.

| Input | How it's set |
|---|---|
| **Camera grade** (0–10) | Judgment based on lab camera scores (PhoneArena), DXOMARK and reviews. Zoom hardware and consistency count. |
| **Display grade** (0–10) | Judgment based on measured brightness (nits at 20% APL), panel, refresh rate and reviews. |
| **Performance grade** (0–10) | Geekbench 6 multicore ÷ 1,100, capped at 10. |
| **Price score** (0–10) | 10 at or below ₹30,000 (India) or $400 (US). Above that: `10 × √(full-credit price ÷ price)`. |

Doubling the price costs about 29% of the price score. A square root keeps
expensive phones in the race when they are clearly better.

### Prices

- **India, listed:** the lowest price for the chosen variant across the brand store, Amazon, Flipkart, Croma, Reliance Digital and Vijay Sales, preferring in-stock listings. Last checked 11 December 2026.
- **India, after bank card:** the listed price minus the best instant bank-card discount or coupon. Each offer only applies to the price at its own store.
- **India, bank card + exchange bonus:** also subtracts the exchange or upgrade bonus. This is only the bonus on top of your old phone's trade-in value, not the trade-in value. Offers marked `"stacks": false` are never added together; the bigger one is used.
- **India, student:** applies to the brand store's price (Samsung Student Advantage, OPPO via UNiDAYS). Apple Education in India does not cover iPhone.
- **US:** launch MSRP for the base model, not street price.
- Each region uses its own price scale. Compare phones within a region, not across regions.

### Limits

- Gaps under 1 point are too small to decide on.
- Camera and display grades are informed judgments, not raw lab numbers. Phones
  marked `provisional` (for example, the Motorola Signature 27) have no lab tests yet.
- Battery life, software support, size and weight are not in the score.
- Prices change daily. Check the live listing before you buy.
- Offers marked as from October or November reports may have ended. Some store pages blocked automated checks, so some prices come from price trackers and news reports. The `note` on each entry says so.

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

1. Edit `data/phones.json`. Add a phone, fix a price, add a variant under `prices.IN.variants` or an offer under `offers.IN`.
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
    "IN": {
      "price": 88328, "ram_gb": 12, "storage_gb": 256, "status": "listed", "checked": "2026-12-11", "source": "https://…",
      "variants": [
        { "ram_gb": 12, "storage_gb": 256, "launch_price": 129999, "price": 88328, "site": "Flipkart", "url": "https://…",
          "listed": [ { "site": "Amazon.in", "price": 104999, "url": "https://…", "in_stock": true } ] }
      ]
    },
    "US": { "price": 1299.99, "status": "launch_msrp" }
  },
  "offers": {
    "IN": [
      { "type": "bank", "site": "Flipkart", "bank": "SBI", "card": "credit card", "amount": 4000, "url": "https://…" },
      { "type": "exchange", "site": "Samsung.com", "amount": 8000, "stacks": false, "url": "https://…" },
      { "type": "student", "site": "Samsung Student Advantage", "store_site": "Samsung.com", "percent": 7, "url": "https://…" }
    ]
  },
  "scenarios": [ { "region": "IN", "label": "Shop quote", "price": 82000, "storage_gb": 256, "source": "https://…" } ]
}
```

Set a region to `null` when the phone isn't sold there. `status` is one of
`listed`, `out_of_stock`, `unverified`, `preorder`, `launch_price`, `launch_msrp` or `tracker_price`.

Offer fields: `type` is `bank`, `exchange`, `student` or `coupon`. Give `amount` or
`percent` (with an optional `cap`), and optionally `min_spend`, `storage_gb` (list of
sizes it applies to) and `stacks: false` when it can't be combined with other offers.

## Sources

- Camera lab scores: [PhoneArena camera benchmarks](https://www.phonearena.com/phones/benchmarks/camera)
- Display brightness: [PhoneArena display benchmarks](https://www.phonearena.com/phones/benchmarks/display)
- CPU: [91mobiles processor rankings](https://www.91mobiles.com/hub/mobile-processors-ranking-list/) (Geekbench 6)
- Camera: [DXOMARK](https://www.dxomark.com/smartphones/) where PhoneArena has no score.
- Prices and offers: Amazon.in, Flipkart, Croma, Reliance Digital, Vijay Sales, brand stores, Smartprix, 91mobiles and launch coverage (Gadgets360, Beebom, Gizbot, Digit), linked per phone in the data.

## License

MIT. The scores are opinions backed by the evidence shown, not lab certifications.
