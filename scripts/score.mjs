#!/usr/bin/env node
// Rank phones from the command line.
//   node scripts/score.mjs                         India, default weights
//   node scripts/score.mjs --region US
//   node scripts/score.mjs --weights 50,15,15,20   camera,display,cpu,price
//   node scripts/score.mjs --max 90000 --deals --csv
//   node scripts/score.mjs --offers bank_exchange --storage 256 --student
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { rank, formatPrice } from "../src/score.js";

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf("--" + name); return i < 0 ? dflt : args[i + 1]; };
const flag = name => args.includes("--" + name);

if (flag("help")) {
  console.log("Options: --region IN|US  --weights c,d,cpu,p  --max PRICE  --offers listed|bank|bank_exchange  --storage GB  --student  --deals  --in-stock  --csv");
  process.exit(0);
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/phones.json"), "utf8"));
const region = opt("region", "IN").toUpperCase();
const w = opt("weights");
const weights = w ? Object.fromEntries(["camera", "display", "cpu", "price"].map((k, i) => [k, Number(w.split(",")[i])])) : undefined;

const rows = rank(data, {
  region,
  weights,
  maxPrice: Number(opt("max", Infinity)),
  includeScenarios: flag("deals"),
  includeOutOfStock: !flag("in-stock"),
  offerMode: opt("offers", "listed"),
  storage: Number(opt("storage", 0)),
  student: flag("student"),
});

if (flag("csv")) {
  console.log("rank,phone,variant,offer,listed,price,camera,display,cpu,price_score,total,status");
  rows.forEach((r, i) => console.log([i + 1, `"${r.name}"`, `"${r.variantLabel}"`, `"${r.scenario || r.applied.map(a => a.offer.type).join("+")}"`, r.listed, r.price, r.grades.camera, r.grades.display, r.grades.cpu, r.priceScore.toFixed(2), r.total.toFixed(2), r.status].join(",")));
} else {
  const pad = (s, n) => String(s).padEnd(n);
  const lpad = (s, n) => String(s).padStart(n);
  console.log(`${pad("#", 4)}${pad("Phone", 40)}${lpad("Price", 12)}${lpad("Cam", 6)}${lpad("Disp", 6)}${lpad("CPU", 6)}${lpad("Price", 7)}${lpad("Index", 7)}`);
  rows.forEach((r, i) => {
    const name = r.name + (r.variant && r.variant.storage_gb ? ` ${r.variant.storage_gb >= 1024 ? r.variant.storage_gb / 1024 + "TB" : r.variant.storage_gb + "GB"}` : "") + (r.scenario ? ` (${r.scenario})` : "") + (r.status === "out_of_stock" ? " *" : "") + (r.provisional ? " ~" : "");
    console.log(`${pad(i + 1, 4)}${pad(name.slice(0, 39), 40)}${lpad(formatPrice(r.price, region, data), 12)}${lpad(r.grades.camera.toFixed(1), 6)}${lpad(r.grades.display.toFixed(1), 6)}${lpad(r.grades.cpu.toFixed(1), 6)}${lpad(r.priceScore.toFixed(1), 7)}${lpad(r.total.toFixed(1), 7)}`);
  });
  console.log("\n* out of stock   ~ estimated grades (no lab tests yet)");
}
