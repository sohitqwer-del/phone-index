// Builds index.html: validates data/phones.json, then inlines it and src/score.js
// into src/template.html so the page works offline and on GitHub Pages.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { validate } from "../src/score.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/phones.json"), "utf8"));

const errors = validate(data);
if (errors.length) {
  console.error("Data errors:\n- " + errors.join("\n- "));
  process.exit(1);
}

const scoreJs = readFileSync(join(root, "src/score.js"), "utf8").replace(/^export /gm, "");
const json = JSON.stringify(data).replace(/</g, "\\u003c");
const html = readFileSync(join(root, "src/template.html"), "utf8")
  .replace("/*__SCORE_JS__*/", () => scoreJs)
  .replace("/*__DATA_JSON__*/null", () => json);

writeFileSync(join(root, "index.html"), html);
console.log(`Built index.html with ${data.phones.length} phones (${(html.length / 1024).toFixed(0)} KB).`);
